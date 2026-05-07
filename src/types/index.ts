/**
 * Shared types for the Wallet Address Reputation Badge extension.
 * All types are strict — no `any`.
 */

export type WalletAddress = string;
export type EthereumAddress = WalletAddress;
/**
 * Family of chain a given address belongs to. Drives detection regex,
 * RPC client, threat-intel list and explorer links throughout the extension.
 */
export type AddressChain = 'evm' | 'solana' | 'bitcoin';

export type Verdict = 'safe' | 'caution' | 'risk' | 'unknown';

export type RiskFlag =
  | 'phishing'
  | 'blacklist'
  | 'malicious'
  | 'honeypot'
  | 'mixer'
  | 'sanctioned'
  | 'fake_token'
  | 'cybercrime'
  | 'money_laundering'
  | 'darkweb'
  | 'financial_crime'
  | 'stealing_attack'
  | 'low_reputation'
  | 'contract_unverified';

export interface SecurityFlag {
  id: RiskFlag;
  label: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

/**
 * Raw on-chain signals fetched from a public RPC / API for the address.
 * Same shape across all supported chains (EVM, Solana, Bitcoin) so the
 * verdict engine can stay chain-agnostic.
 *
 *   - `isContract`   - EVM smart-contract / Solana program / BTC P2SH script
 *   - `txCount`      - total transactions (or signatures, on Solana) the address has been part of
 *   - `balanceNative`- raw native-token balance, smallest-unit, as a string
 *                       (wei on EVM, lamports on Solana, satoshis on BTC).
 *                       Stringly-typed to stay JSON-safe across messaging.
 */
export interface OnChainInfo {
  isContract: boolean;
  txCount: number;
  balanceNative: string;
}

export interface ReputationReport {
  address: WalletAddress;
  ens?: string;
  chainId: number;
  chain: AddressChain;
  verdict: Verdict;
  riskScore: number; // 0 (safe) → 100 (highest risk)
  reason: string;
  contractType: 'eoa' | 'contract' | 'unknown';
  flags: SecurityFlag[];
  honeypot: boolean;
  phishing: boolean;
  blacklist: boolean;
  malicious: boolean;
  isContract: boolean;
  recommendation: string;
  lastChecked: number; // unix epoch ms
  /** Origin of this report. `partial` = on-chain only, GoPlus didn't answer in time yet. */
  source: 'goplus' | 'cache' | 'onchain' | 'partial';
  /** On-chain enrichment (tx count, balance hex). Optional — present when RPC answered. */
  onchain?: OnChainInfo;
}

/** Raw response shape from GoPlus address-security endpoint. Only the fields we use. */
export interface GoPlusAddressSecurityResult {
  cybercrime?: '0' | '1';
  money_laundering?: '0' | '1';
  number_of_malicious_contracts_created?: string;
  financial_crime?: '0' | '1';
  darkweb_transactions?: '0' | '1';
  reinit?: '0' | '1';
  phishing_activities?: '0' | '1';
  fake_kyc?: '0' | '1';
  blacklist_doubt?: '0' | '1';
  fake_standard_interface?: '0' | '1';
  stealing_attack?: '0' | '1';
  blackmail_activities?: '0' | '1';
  sanctioned?: '0' | '1';
  malicious_mining_activities?: '0' | '1';
  mixer?: '0' | '1';
  fake_token?: '0' | '1';
  honeypot_related_address?: '0' | '1';
  contract_address?: '0' | '1';
  data_source?: string;
}

export interface GoPlusEnvelope<T> {
  code: number;
  message: string;
  result: T;
}

export type GoPlusAddressResponse = GoPlusEnvelope<GoPlusAddressSecurityResult>;

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export type BadgeSize = 'sm' | 'md' | 'lg';
export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right' | 'auto';
export type ThemeMode = 'dark' | 'light';

export interface ExtensionSettings {
  enabled: boolean;
  autoScan: boolean;
  notifications: boolean;
  theme: ThemeMode;
  badgeSize: BadgeSize;
  tooltipPosition: TooltipPosition;
  scanFrequencyMs: number;
}

export interface ScanRecord {
  address: WalletAddress;
  ens?: string;
  verdict: Verdict;
  riskScore: number;
  timestamp: number;
  url?: string;
}

export interface DashboardStats {
  totalScanned: number;
  safe: number;
  caution: number;
  risk: number;
  recent: ScanRecord[];
}

export type RuntimeMessage =
  | { type: 'CHECK_ADDRESS'; address: WalletAddress; ens?: string }
  | { type: 'GET_REPORT'; address: WalletAddress }
  | { type: 'CLEAR_CACHE' }
  | { type: 'GET_SETTINGS' }
  | { type: 'SAVE_SETTINGS'; settings: ExtensionSettings }
  | { type: 'GET_STATS' }
  | { type: 'OPEN_PANEL'; address: WalletAddress }
  | { type: 'TOGGLE_ENABLED'; enabled: boolean }
  | { type: 'CONTEXT_CHECK'; address: WalletAddress };

export type RuntimeResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };
