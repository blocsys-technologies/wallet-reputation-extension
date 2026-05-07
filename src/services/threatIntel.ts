import type { AddressChain, CacheEntry, WalletAddress } from '@/types';
import { CACHE_TTL_MS, OFAC_LIST_URLS } from '@/utils/constants';
import { isExtensionContext, normalizeAddress } from '@/utils/helpers';

/**
 * Multi-chain threat intelligence (free, public, real data).
 *
 * Data source: https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses
 *   - sanctioned_addresses_ETH.json    (also covers all EVM chains)
 *   - sanctioned_addresses_SOL.json
 *   - sanctioned_addresses_BTC.json
 *
 * Each list is a flat JSON array of address strings, auto-rebuilt nightly
 * from the OFAC SDN list. We fetch them into chrome.storage.local on first
 * lookup per chain and cache for 24h.
 */

export interface ThreatIntelHit {
  source: 'ofac';
  label: string;
  url: string;
}

export interface ThreatIntelResult {
  hits: ThreatIntelHit[];
}

type IntelChainKey = 'eth' | 'sol' | 'btc';

const STORAGE_KEY: Record<IntelChainKey, string> = {
  eth: 'warb.ti.ofac.eth',
  sol: 'warb.ti.ofac.sol',
  btc: 'warb.ti.ofac.btc',
};

function chainKeyFor(chain: AddressChain): IntelChainKey {
  if (chain === 'solana') return 'sol';
  if (chain === 'bitcoin') return 'btc';
  return 'eth';
}

// In-memory snapshot of each loaded list, so we don't hit chrome.storage on
// every address check during a single page load.
const memCache: Partial<Record<IntelChainKey, Set<string>>> = {};

async function getLocal<T>(key: string): Promise<T | null> {
  if (!isExtensionContext()) return null;
  const data = await chrome.storage.local.get(key);
  return (data[key] as T | undefined) ?? null;
}

async function setLocal<T>(key: string, value: T): Promise<void> {
  if (!isExtensionContext()) return;
  await chrome.storage.local.set({ [key]: value });
}

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
    if (!res.ok) throw new Error(`Threat intel HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pull a chain's address strings out of whatever shape the upstream returns.
 * The 0xB10C lists are flat arrays of strings, but we tolerate `{addresses: [...]}`
 * shapes for forward-compat.
 */
function extractAddresses(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === 'string');
  if (raw && typeof raw === 'object') {
    const maybe = (raw as Record<string, unknown>).addresses;
    if (Array.isArray(maybe)) return maybe.filter((v): v is string => typeof v === 'string');
  }
  return [];
}

async function loadOfacSet(chain: IntelChainKey): Promise<Set<string>> {
  const memHit = memCache[chain];
  if (memHit) return memHit;

  const cached = await getLocal<CacheEntry<string[]>>(STORAGE_KEY[chain]);
  if (cached && cached.expiresAt > Date.now()) {
    const set = new Set(cached.value);
    memCache[chain] = set;
    return set;
  }

  const raw = await fetchJson(OFAC_LIST_URLS[chain], 7000);
  const set = new Set<string>();
  for (const v of extractAddresses(raw)) {
    const norm = normalizeAddress(v);
    if (norm) {
      set.add(norm);
    } else {
      // Bitcoin/Solana addresses that didn't match our regex still go in raw —
      // OFAC sometimes lists historical/legacy formats.
      set.add(v.trim());
    }
  }

  const entry: CacheEntry<string[]> = {
    value: Array.from(set),
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  await setLocal(STORAGE_KEY[chain], entry);
  memCache[chain] = set;
  return set;
}

/** Check an address against the appropriate OFAC list for its chain. */
export async function checkThreatIntel(
  address: WalletAddress,
  chain: AddressChain,
): Promise<ThreatIntelResult> {
  try {
    const key = chainKeyFor(chain);
    const ofac = await loadOfacSet(key);
    const candidates = new Set<string>();
    candidates.add(address);
    // EVM: addresses are case-insensitive; normalize both ways.
    if (chain === 'evm') candidates.add(address.toLowerCase());
    // Bitcoin bech32: lowercased; legacy/P2SH: case-sensitive.
    if (chain === 'bitcoin' && address.startsWith('bc1')) {
      candidates.add(address.toLowerCase());
    }
    for (const c of candidates) {
      if (ofac.has(c)) {
        return {
          hits: [
            {
              source: 'ofac',
              label: `OFAC Sanctions (${chain.toUpperCase()})`,
              url: OFAC_LIST_URLS[key],
            },
          ],
        };
      }
    }
    return { hits: [] };
  } catch {
    // If intel fetch fails, treat as no-hit (never block UX).
    return { hits: [] };
  }
}
