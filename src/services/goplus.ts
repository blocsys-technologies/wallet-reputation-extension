import type {
  AddressChain,
  GoPlusAddressResponse,
  GoPlusAddressSecurityResult,
  WalletAddress,
} from '@/types';
import {
  GOPLUS_API_BASE,
  REQUEST_THROTTLE_MS,
  ENS_RESOLVER_BASE,
  FETCH_TIMEOUT_MS,
  FETCH_MAX_RETRIES,
  FETCH_RETRY_BACKOFF_MS,
} from '@/utils/constants';
import { sleep, isEnsName, errorMessage } from '@/utils/helpers';

/**
 * GoPlus Security API — security-flag fetcher (free, no API key).
 *
 * Docs: https://docs.gopluslabs.io/reference/api-overview-for-token-security
 * Endpoint: GET /address_security/{address}?chain_id=1
 *
 * The wallet-level `address_security` endpoint is **EVM-only**. For Solana
 * GoPlus exposes only a *token*-security endpoint (we don't use it here, since
 * the user's address might be a regular wallet, not an SPL mint). For Bitcoin
 * GoPlus has no equivalent. So this module returns `null` for non-EVM chains
 * — the reputation orchestrator falls back to on-chain + OFAC threat intel.
 *
 * This module is intentionally tiny: it only knows how to ask GoPlus for the
 * security flags of one address. Caching, retries, fallbacks, and report
 * assembly are handled by `services/reputation.ts`.
 */

let lastRequestAt = 0;
async function throttle(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestAt;
  if (elapsed < REQUEST_THROTTLE_MS) {
    await sleep(REQUEST_THROTTLE_MS - elapsed);
  }
  lastRequestAt = Date.now();
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch raw GoPlus security signals for one address.
 *
 * Returns the parsed `result` object on success or `null` on any failure
 * (timeout, HTTP error, malformed response, GoPlus reporting `code !== 1`).
 * NEVER throws — the caller decides what to do when GoPlus is unavailable.
 */
export async function fetchSecurityFlags(
  address: WalletAddress,
  chainId: number,
  chain: AddressChain = 'evm',
): Promise<GoPlusAddressSecurityResult | null> {
  // Wallet-level GoPlus endpoint is EVM-only; non-EVM = no upstream available.
  if (chain !== 'evm') return null;
  const url = `${GOPLUS_API_BASE}/address_security/${address}?chain_id=${chainId}`;
  for (let attempt = 0; attempt <= FETCH_MAX_RETRIES; attempt += 1) {
    await throttle();
    try {
      const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS);
      if (!res.ok) {
        // Only retry transient statuses.
        if ((res.status >= 500 || res.status === 429 || res.status === 408) && attempt < FETCH_MAX_RETRIES) {
          await sleep(FETCH_RETRY_BACKOFF_MS * Math.pow(2, attempt));
          continue;
        }
        // eslint-disable-next-line no-console
        console.warn(`[WARB] GoPlus HTTP ${res.status} for ${address}`);
        return null;
      }
      const json = (await res.json()) as GoPlusAddressResponse;
      if (typeof json !== 'object' || json === null || json.code !== 1 || !json.result) {
        return null;
      }
      return json.result;
    } catch (e) {
      if (attempt < FETCH_MAX_RETRIES) {
        await sleep(FETCH_RETRY_BACKOFF_MS * Math.pow(2, attempt));
        continue;
      }
      // eslint-disable-next-line no-console
      console.warn(`[WARB] GoPlus failed for ${address}:`, errorMessage(e));
      return null;
    }
  }
  return null;
}

interface EnsIdeasResolveResponse {
  address?: string;
  name?: string;
}

/** Resolve an ENS name (`*.eth`) to an EOA address; returns null on failure. */
export async function resolveEnsToAddress(name: string): Promise<WalletAddress | null> {
  if (!isEnsName(name)) return null;
  try {
    const res = await fetchWithTimeout(
      `${ENS_RESOLVER_BASE}/${encodeURIComponent(name)}`,
      FETCH_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as EnsIdeasResolveResponse;
    const addr = data.address;
    if (!addr || !/^0x[a-fA-F0-9]{40}$/.test(addr)) return null;
    return addr.toLowerCase();
  } catch {
    return null;
  }
}

