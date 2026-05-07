import type { AddressChain, WalletAddress } from '@/types';
import { BITCOIN_CHAIN_ID, SOLANA_CHAIN_ID } from './constants';

/**
 * Per-chain regex used both for scanning page text and for normalization.
 * Each is an *anchored* version (no /g) — the page scanner uses the global
 * versions exported from `constants.ts`.
 */
const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BTC_RE = /^(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[02-9ac-hj-np-z]{6,87})$/;

/**
 * Normalize a candidate address to its canonical form.
 *  - EVM         → lowercase 0x-prefixed hex
 *  - Solana      → as-is (case-sensitive base58)
 *  - Bitcoin     → bech32 → lowercase, base58 → as-is (case-sensitive)
 * Returns null if the string isn't a recognized wallet address.
 */
export function normalizeAddress(addr: string): WalletAddress | null {
  if (!addr) return null;
  const trimmed = addr.trim();
  if (EVM_RE.test(trimmed)) return trimmed.toLowerCase();
  if (BTC_RE.test(trimmed)) {
    return trimmed.startsWith('bc1') ? trimmed.toLowerCase() : trimmed;
  }
  if (SOL_RE.test(trimmed)) return trimmed;
  return null;
}

export function detectAddressChain(address: string): AddressChain | null {
  if (EVM_RE.test(address)) return 'evm';
  if (BTC_RE.test(address)) return 'bitcoin';
  if (SOL_RE.test(address)) return 'solana';
  return null;
}

/**
 * Infer the active EVM chain from the host the user is currently browsing.
 * Falls back to Ethereum (1) for sites we don't recognize.
 */
export function inferEvmChainIdFromUrl(url?: string): number {
  if (!url) return 1;
  const lower = url.toLowerCase();
  if (lower.includes('polygonscan.com') || lower.includes('polygon.technology')) return 137;
  if (lower.includes('basescan.org') || lower.includes('base.org')) return 8453;
  if (lower.includes('arbiscan.io') || lower.includes('arbitrum')) return 42161;
  if (lower.includes('optimistic.etherscan.io') || lower.includes('optimism.io')) return 10;
  if (lower.includes('bscscan.com') || lower.includes('bnbchain.org')) return 56;
  if (
    lower.includes('snowtrace.io') ||
    lower.includes('avascan.info') ||
    lower.includes('avax.network')
  ) {
    return 43114;
  }
  return 1;
}

/**
 * Per-chain numeric chain id used for the GoPlus call & explorer links.
 * For Solana this is `101` (GoPlus convention), for Bitcoin we use 0 — there
 * is no chain id concept, but we keep the field for a uniform report shape.
 */
export function chainIdFor(chain: AddressChain, pageUrl?: string): number {
  if (chain === 'solana') return SOLANA_CHAIN_ID;
  if (chain === 'bitcoin') return BITCOIN_CHAIN_ID;
  return inferEvmChainIdFromUrl(pageUrl);
}

export function getExplorerLabel(chain: AddressChain, chainId: number): string {
  if (chain === 'bitcoin') return 'mempool.space';
  if (chain === 'solana') return 'Solscan';
  if (chainId === 137) return 'PolygonScan';
  if (chainId === 8453) return 'BaseScan';
  if (chainId === 42161) return 'Arbiscan';
  if (chainId === 10) return 'Optimistic Etherscan';
  if (chainId === 56) return 'BscScan';
  if (chainId === 43114) return 'SnowTrace';
  return 'Etherscan';
}

export function getChainLabel(chain: AddressChain, chainId: number): string {
  if (chain === 'bitcoin') return 'Bitcoin';
  if (chain === 'solana') return 'Solana';
  if (chainId === 137) return 'Polygon';
  if (chainId === 8453) return 'Base';
  if (chainId === 42161) return 'Arbitrum';
  if (chainId === 10) return 'Optimism';
  if (chainId === 56) return 'BNB Chain';
  if (chainId === 43114) return 'Avalanche C-Chain';
  return 'Ethereum';
}

export function getExplorerUrl(address: string, chain: AddressChain, chainId: number): string {
  if (chain === 'bitcoin') return `https://mempool.space/address/${address}`;
  if (chain === 'solana') return `https://solscan.io/account/${address}`;
  if (chainId === 137) return `https://polygonscan.com/address/${address}`;
  if (chainId === 8453) return `https://basescan.org/address/${address}`;
  if (chainId === 42161) return `https://arbiscan.io/address/${address}`;
  if (chainId === 10) return `https://optimistic.etherscan.io/address/${address}`;
  if (chainId === 56) return `https://bscscan.com/address/${address}`;
  if (chainId === 43114) return `https://snowtrace.io/address/${address}`;
  return `https://etherscan.io/address/${address}`;
}

/** "0x1234…abcd" — short form for UI. */
export function shortenAddress(addr: string, head = 6, tail = 4): string {
  if (!addr) return '';
  if (addr.length <= head + tail + 2) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

/** Generic debouncer with cancel(). */
export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  waitMs: number,
): { (...args: TArgs): void; cancel: () => void } {
  let t: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: TArgs): void => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), waitMs);
  };
  debounced.cancel = (): void => {
    if (t) clearTimeout(t);
    t = undefined;
  };
  return debounced;
}

export function nowMs(): number {
  return Date.now();
}

export function chunk<T>(arr: readonly T[], size: number): T[][] {
  if (size <= 0) return [arr.slice()];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function uniq<T>(items: readonly T[]): T[] {
  return Array.from(new Set(items));
}

/** Check ENS-like string (label.eth). */
export function isEnsName(input: string): boolean {
  return /^[a-z0-9-]{3,}\.eth$/i.test(input.trim());
}

/** Sleep helper. */
export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Format relative time: "12s ago", "3m ago", "1h ago". */
export function timeAgo(ts: number, ref: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((ref - ts) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/** Robust runtime detection — true when running inside a Chrome extension context. */
export function isExtensionContext(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.runtime !== 'undefined' &&
    typeof chrome.runtime.id === 'string'
  );
}

/** Type-guard: is value an `Error`? */
export function isError(e: unknown): e is Error {
  return e instanceof Error;
}

export function errorMessage(e: unknown): string {
  if (isError(e)) return e.message;
  if (typeof e === 'string') return e;
  try {
    return JSON.stringify(e);
  } catch {
    return 'Unknown error';
  }
}
