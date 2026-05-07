import type {
  GoPlusAddressSecurityResult,
  OnChainInfo,
  ReputationReport,
  WalletAddress,
} from '@/types';
import {
  CACHE_TTL_MS,
  GOPLUS_SOFT_WAIT_MS,
  UNKNOWN_CACHE_TTL_MS,
} from '@/utils/constants';
import { buildReputationReport, buildUnknownReport } from '@/utils/verdict';
import { memoryCache, persistentCache } from './storage';
import { fetchOnChainInfo } from './onchain';
import { fetchSecurityFlags, resolveEnsToAddress } from './goplus';
import { checkThreatIntel } from './threatIntel';
import { chainIdFor, detectAddressChain } from '@/utils/helpers';

/**
 * Reputation orchestrator — the single entrypoint everything else calls.
 *
 *   1. Cache check (memory → chrome.storage.local).
 *   2. Fire BOTH free upstreams in parallel:
 *        - on-chain RPC (PublicNode / LlamaNodes / Ankr) — typically <500 ms
 *        - GoPlus security flags                       — sometimes 5-10 s
 *   3. As soon as on-chain returns we wait at most `GOPLUS_SOFT_WAIT_MS` for
 *      GoPlus. If GoPlus answers in that window we return a FULL report.
 *      Otherwise we return a PARTIAL report immediately (verdict capped at
 *      `caution`, reason explains "security data still loading").
 *   4. If GoPlus eventually answers AFTER we returned, the cache is upgraded
 *      to a full 24h-TTL report so the next scan is full-fidelity.
 *
 * Net effect: badges always render fast. A slow GoPlus never blocks the UI.
 */

const inflight = new Map<WalletAddress, Promise<ReputationReport>>();

export interface FetchReputationOptions {
  /** Skip cache lookups and force a fresh upstream call. */
  force?: boolean;
  /** Optional ENS name to attach to the report. */
  ens?: string;
  pageUrl?: string;
}

export async function fetchReputation(
  address: WalletAddress,
  opts: FetchReputationOptions = {},
): Promise<ReputationReport> {
  const { force = false, ens, pageUrl } = opts;

  if (!force) {
    const mem = memoryCache.get(address);
    if (mem && mem.source !== 'partial' && mem.verdict !== 'unknown') return mem;
    const persisted = await persistentCache.get(address);
    if (persisted) {
      if (persisted.source !== 'partial' && persisted.verdict !== 'unknown') {
        memoryCache.set(address, persisted);
        return persisted;
      }
    }
  }

  const existing = inflight.get(address);
  if (existing) return existing;

  const promise = orchestrate(address, ens, pageUrl).finally(() => inflight.delete(address));
  inflight.set(address, promise);
  return promise;
}

/**
 * Race on-chain + GoPlus and produce a report. Never throws — falls back to
 * stale cache or `unknown` if everything is dead.
 */
async function orchestrate(
  address: WalletAddress,
  ens: string | undefined,
  pageUrl: string | undefined,
): Promise<ReputationReport> {
  const chain = detectAddressChain(address);
  if (!chain) return buildUnknownReport(address, 0, 'evm', ens);
  const chainId = chainIdFor(chain, pageUrl);

  // Real-data path — deterministic + fast (works for EVM, Solana, Bitcoin):
  //   1) on-chain RPC / API   (free, no key, 1-3 redundant endpoints per chain)
  //   2) OFAC threat intel    (free, no key, cached locally 24h, per-chain list)
  //   3) GoPlus security flags (EVM-only, fired in background, never blocks UI)
  const onchainPromise: Promise<OnChainInfo | null> = fetchOnChainInfo(
    address,
    chain,
    chainId,
  ).catch(() => null);
  const intelPromise = checkThreatIntel(address, chain);
  const goplusPromise: Promise<GoPlusAddressSecurityResult | null> = fetchSecurityFlags(
    address,
    chainId,
    chain,
  ).then((v) => v ?? null);

  const [onchain, intel] = await Promise.all([onchainPromise, intelPromise]);

  // Hard HIGH RISK if address is in real threat-intel (e.g. OFAC SDN).
  if (intel.hits.length > 0) {
    const lastChecked = Date.now();
    const report: ReputationReport = {
      address,
      ens,
      chainId,
      chain,
      verdict: 'risk',
      riskScore: 95,
      reason: `Listed in ${intel.hits[0].label}.`,
      contractType: onchain?.isContract ? 'contract' : onchain ? 'eoa' : 'unknown',
      flags: [
        {
          id: 'sanctioned',
          label: 'Sanctioned',
          description: 'Listed on sanctions registries (e.g. OFAC SDN).',
          severity: 'high',
        },
      ],
      honeypot: false,
      phishing: false,
      blacklist: false,
      malicious: false,
      isContract: onchain?.isContract ?? false,
      recommendation:
        'Do NOT send funds. This address is sanctioned or officially flagged. Use compliance guidance.',
      lastChecked,
      source: 'onchain',
      onchain: onchain ?? undefined,
    };
    memoryCache.set(address, report, CACHE_TTL_MS);
    await persistentCache.set(address, report, CACHE_TTL_MS);
    return report;
  }

  // Build a final verdict NOW from real data we already have (on-chain + intel).
  const lastChecked = Date.now();
  let report: ReputationReport;

  if (onchain) {
    report = buildReputationReport({
      address,
      chain,
      ens,
      goplus: null,
      onchain,
      chainId,
      lastChecked,
      source: 'onchain',
    });
    memoryCache.set(address, report, CACHE_TTL_MS);
    await persistentCache.set(address, report, CACHE_TTL_MS);
  } else {
    // Stale or unknown last resort.
    const staleMem = memoryCache.getStale(address);
    if (staleMem) {
      report = staleMem;
    } else {
      const stalePersisted = await persistentCache.getStale(address);
      if (stalePersisted) {
        report = stalePersisted;
      } else {
        report = buildUnknownReport(address, chainId, chain, ens);
      }
    }
    memoryCache.set(address, report, UNKNOWN_CACHE_TTL_MS);
    await persistentCache.set(address, report, UNKNOWN_CACHE_TTL_MS);
  }

  // GoPlus runs in the background ONLY to enrich the cache for the next scan
  // (EVM-only — `fetchSecurityFlags` already returns null for Solana/Bitcoin).
  // It cannot block, change, or downgrade the answer the user already got.
  if (chain === 'evm') {
    void Promise.race([
      goplusPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), GOPLUS_SOFT_WAIT_MS)),
    ]).then(async (gop) => {
      if (!gop) return;
      const enriched = buildReputationReport({
        address,
        chain,
        ens,
        goplus: gop,
        onchain,
        chainId,
        lastChecked: Date.now(),
        source: 'goplus',
      });
      memoryCache.set(address, enriched, CACHE_TTL_MS);
      await persistentCache.set(address, enriched, CACHE_TTL_MS);
    });
  }

  return report;
}

/**
 * Fetch many reports in parallel with sensible concurrency.
 * Failures never crash the caller — `fetchReputation` returns a fallback
 * report instead of throwing.
 */
export async function fetchReputationsBatch(
  addresses: readonly WalletAddress[],
  concurrency = 4,
): Promise<ReputationReport[]> {
  const results: ReputationReport[] = [];
  let cursor = 0;
  const workers = new Array(Math.min(concurrency, Math.max(addresses.length, 1)))
    .fill(0)
    .map(async () => {
      while (cursor < addresses.length) {
        const idx = cursor++;
        results[idx] = await fetchReputation(addresses[idx]);
      }
    });
  await Promise.all(workers);
  return results;
}

export { resolveEnsToAddress };
