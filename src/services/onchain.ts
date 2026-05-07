import type { AddressChain, OnChainInfo, WalletAddress } from '@/types';
import {
  BTC_API_ENDPOINTS,
  RPC_ENDPOINTS,
  RPC_ENDPOINTS_BY_CHAIN,
  RPC_TIMEOUT_MS,
  SOLANA_RPC_ENDPOINTS,
} from '@/utils/constants';
import { errorMessage } from '@/utils/helpers';

/**
 * Multi-chain on-chain client.
 *
 * One unified entrypoint, `fetchOnChainInfo(address, chain, chainId)`, which
 * dispatches to the right transport for the address's chain family:
 *
 *   - EVM     — JSON-RPC batch (`eth_getCode` + `eth_getTransactionCount`
 *               + `eth_getBalance`) against PublicNode / Llama / Ankr
 *   - Solana  — JSON-RPC (`getAccountInfo` + `getSignaturesForAddress`
 *               + `getBalance`) against PublicNode / Solana mainnet-beta / Ankr
 *   - Bitcoin — REST (`/address/{addr}`) against Blockstream Esplora,
 *               then mempool.space as a fallback
 *
 * All transports honor the same tight `RPC_TIMEOUT_MS` and try multiple
 * endpoints in order, so a single endpoint outage never blocks the rest of
 * the pipeline. The function never throws on transient errors — callers can
 * catch and treat `null`/throw uniformly.
 */

// ─── shared helpers ─────────────────────────────────────────────────────────

interface RpcRequest<P = unknown[]> {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: P;
}

interface RpcResponse<T> {
  jsonrpc: '2.0';
  id: number;
  result?: T;
  error?: { code: number; message: string };
}

async function postJson<TBody, TResp>(
  url: string,
  body: TBody,
  timeoutMs: number,
): Promise<TResp> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    return (await res.json()) as TResp;
  } finally {
    clearTimeout(timer);
  }
}

async function getJson<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function parseHexInt(hex: string | undefined): number {
  if (!hex) return 0;
  const n = Number.parseInt(hex, 16);
  return Number.isFinite(n) ? n : 0;
}

// ─── EVM ────────────────────────────────────────────────────────────────────

async function fetchEvmInfo(
  address: WalletAddress,
  chainId: number,
): Promise<OnChainInfo> {
  const calls: RpcRequest[] = [
    { jsonrpc: '2.0', id: 1, method: 'eth_getCode', params: [address, 'latest'] },
    { jsonrpc: '2.0', id: 2, method: 'eth_getTransactionCount', params: [address, 'latest'] },
    { jsonrpc: '2.0', id: 3, method: 'eth_getBalance', params: [address, 'latest'] },
  ];

  let lastErr: unknown;
  const endpoints = RPC_ENDPOINTS_BY_CHAIN[chainId] ?? RPC_ENDPOINTS;
  for (const url of endpoints) {
    try {
      const responsesRaw = await postJson<RpcRequest[], RpcResponse<string>[] | RpcResponse<string>>(
        url,
        calls,
        RPC_TIMEOUT_MS,
      );
      const responses = Array.isArray(responsesRaw) ? responsesRaw : [responsesRaw];
      const byId = new Map<number, RpcResponse<string>>();
      for (const r of responses) byId.set(r.id, r);

      const codeRes = byId.get(1);
      const txRes = byId.get(2);
      const balRes = byId.get(3);
      if (!codeRes || !txRes || !balRes) throw new Error('RPC response missing fields');
      if (codeRes.error || txRes.error || balRes.error) {
        throw new Error(
          codeRes.error?.message ??
            txRes.error?.message ??
            balRes.error?.message ??
            'RPC error',
        );
      }

      const code = codeRes.result ?? '0x';
      const isContract = code !== '0x' && code !== '0x0' && code.length > 2;
      const txCount = parseHexInt(txRes.result);
      return {
        isContract,
        txCount,
        balanceNative: balRes.result ?? '0x0',
      };
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.warn(`[WARB] EVM RPC ${url} failed:`, errorMessage(err));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All EVM RPCs failed');
}

// ─── Solana ─────────────────────────────────────────────────────────────────

interface SolAccountInfoResult {
  value: { executable: boolean; lamports: number } | null;
}
interface SolBalanceResult {
  value: number;
}
type SolSignaturesResult = Array<{ signature: string }>;

async function fetchSolanaInfo(address: WalletAddress): Promise<OnChainInfo> {
  // Three logical RPCs, batched to one HTTP round-trip per endpoint.
  const calls: RpcRequest[] = [
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'getAccountInfo',
      params: [address, { encoding: 'base64' }],
    },
    {
      jsonrpc: '2.0',
      id: 2,
      method: 'getSignaturesForAddress',
      params: [address, { limit: 1000 }],
    },
    { jsonrpc: '2.0', id: 3, method: 'getBalance', params: [address] },
  ];

  let lastErr: unknown;
  for (const url of SOLANA_RPC_ENDPOINTS) {
    try {
      const responsesRaw = await postJson<
        RpcRequest[],
        | RpcResponse<SolAccountInfoResult | SolBalanceResult | SolSignaturesResult>[]
        | RpcResponse<SolAccountInfoResult | SolBalanceResult | SolSignaturesResult>
      >(url, calls, RPC_TIMEOUT_MS);
      const responses = Array.isArray(responsesRaw) ? responsesRaw : [responsesRaw];
      const byId = new Map<number, RpcResponse<unknown>>();
      for (const r of responses) byId.set(r.id, r);

      const acct = byId.get(1) as RpcResponse<SolAccountInfoResult> | undefined;
      const sigs = byId.get(2) as RpcResponse<SolSignaturesResult> | undefined;
      const bal = byId.get(3) as RpcResponse<SolBalanceResult> | undefined;
      if (!acct || !sigs || !bal) throw new Error('Solana RPC response missing fields');
      if (acct.error || sigs.error || bal.error) {
        throw new Error(
          acct.error?.message ??
            sigs.error?.message ??
            bal.error?.message ??
            'Solana RPC error',
        );
      }

      const accountValue = acct.result?.value ?? null;
      const isContract = Boolean(accountValue?.executable);
      const txCount = Array.isArray(sigs.result) ? sigs.result.length : 0;
      const lamports = bal.result?.value ?? 0;
      return {
        isContract,
        txCount,
        balanceNative: String(lamports),
      };
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.warn(`[WARB] Solana RPC ${url} failed:`, errorMessage(err));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All Solana RPCs failed');
}

// ─── Bitcoin ────────────────────────────────────────────────────────────────

interface EsploraAddressResponse {
  address: string;
  chain_stats?: {
    funded_txo_sum?: number;
    spent_txo_sum?: number;
    tx_count?: number;
  };
  mempool_stats?: {
    funded_txo_sum?: number;
    spent_txo_sum?: number;
    tx_count?: number;
  };
}

async function fetchBitcoinInfo(address: WalletAddress): Promise<OnChainInfo> {
  let lastErr: unknown;
  for (const base of BTC_API_ENDPOINTS) {
    try {
      const data = await getJson<EsploraAddressResponse>(
        `${base}/address/${address}`,
        RPC_TIMEOUT_MS,
      );
      const chain = data.chain_stats ?? {};
      const mp = data.mempool_stats ?? {};
      const txCount = (chain.tx_count ?? 0) + (mp.tx_count ?? 0);
      const fundedSum = (chain.funded_txo_sum ?? 0) + (mp.funded_txo_sum ?? 0);
      const spentSum = (chain.spent_txo_sum ?? 0) + (mp.spent_txo_sum ?? 0);
      const balanceSats = Math.max(0, fundedSum - spentSum);
      // P2SH addresses (start with '3') are scripts — closest analogue to a "contract".
      const isContract = address.startsWith('3');
      return {
        isContract,
        txCount,
        balanceNative: String(balanceSats),
      };
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.warn(`[WARB] BTC API ${base} failed:`, errorMessage(err));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All Bitcoin APIs failed');
}

// ─── public dispatch ────────────────────────────────────────────────────────

/**
 * Fetch on-chain info for a single address. Tries each public RPC / API in
 * order until one succeeds. Honors a tight per-endpoint timeout so a stuck
 * upstream never blocks the rest of the pipeline.
 */
export async function fetchOnChainInfo(
  address: WalletAddress,
  chain: AddressChain = 'evm',
  chainId = 1,
): Promise<OnChainInfo> {
  switch (chain) {
    case 'solana':
      return fetchSolanaInfo(address);
    case 'bitcoin':
      return fetchBitcoinInfo(address);
    case 'evm':
    default:
      return fetchEvmInfo(address, chainId);
  }
}
