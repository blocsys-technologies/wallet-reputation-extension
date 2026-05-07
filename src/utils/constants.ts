import type { ExtensionSettings, SecurityFlag, RiskFlag } from '@/types';

export const BRAND = {
  name: 'Wallet Address Reputation Badge',
  shortName: 'Wallet Reputation',
  tagline: 'Caller ID for Crypto Wallets',
  developer: 'Blocsys',
  website: 'https://blocsys.com',
  productPage: 'https://blocsys.com/wallet-address-reputation-badge',
  support: 'https://blocsys.com/contact',
  privacy: 'https://blocsys.com/privacy-policy',
} as const;

/** Ethereum mainnet chain id used for GoPlus queries. */
export const CHAIN_ID = 1;

/** Numeric chain ids we use for non-EVM chains internally (GoPlus uses these). */
export const SOLANA_CHAIN_ID = 101;
export const BITCOIN_CHAIN_ID = 0; // not used by GoPlus address_security

/** Strict EIP-55 / hex address regex (40 hex chars). */
export const ETH_ADDRESS_REGEX = /0x[a-fA-F0-9]{40}/g;
/** Solana base58 wallet regex (common lengths 32-44). */
export const SOL_ADDRESS_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
/**
 * Bitcoin address regex — matches all three modern formats:
 *   - P2PKH legacy:  starts with 1, base58, 26-34 chars
 *   - P2SH:          starts with 3, base58, 26-34 chars
 *   - Bech32 SegWit: starts with bc1, lowercase + digits, 39-59 chars
 * NOTE: anchored with word boundaries; does NOT validate the checksum.
 */
export const BTC_ADDRESS_REGEX =
  /\b(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[02-9ac-hj-np-z]{6,87})\b/g;

/** ENS detection regex (basic). */
export const ENS_REGEX = /\b[a-z0-9-]{3,}\.eth\b/gi;

export const GOPLUS_API_BASE = 'https://api.gopluslabs.io/api/v1';
/** ENS reverse-resolve service (free, no key). Used as a tiny convenience for "label.eth → 0x…". */
export const ENS_RESOLVER_BASE = 'https://api.ensideas.com/ens/resolve';

/**
 * Free, permanent, no-key Ethereum JSON-RPC endpoints used for the FAST primary
 * lookup (contract vs. EOA, tx count, balance). We try them in order; the first
 * one that responds wins, so a single endpoint outage never blocks us.
 *
 * All publicly hosted and require no signup / API key:
 *   - PublicNode (Allnodes)         — https://www.publicnode.com/
 *   - LlamaNodes                    — https://llamanodes.com/
 *   - Ankr public                   — https://www.ankr.com/rpc/
 */
export const RPC_ENDPOINTS = [
  'https://ethereum-rpc.publicnode.com',
  'https://eth.llamarpc.com',
  'https://rpc.ankr.com/eth',
] as const;

export const RPC_ENDPOINTS_BY_CHAIN: Record<number, readonly string[]> = {
  1: RPC_ENDPOINTS,
  137: [
    'https://polygon-rpc.com',
    'https://polygon-bor-rpc.publicnode.com',
    'https://rpc.ankr.com/polygon',
  ],
  8453: [
    'https://mainnet.base.org',
    'https://base-rpc.publicnode.com',
    'https://rpc.ankr.com/base',
  ],
  42161: [
    'https://arb1.arbitrum.io/rpc',
    'https://arbitrum-one-rpc.publicnode.com',
    'https://rpc.ankr.com/arbitrum',
  ],
  10: [
    'https://mainnet.optimism.io',
    'https://optimism-rpc.publicnode.com',
    'https://rpc.ankr.com/optimism',
  ],
  56: [
    'https://bsc-dataseed.binance.org',
    'https://bsc-rpc.publicnode.com',
    'https://rpc.ankr.com/bsc',
  ],
  43114: [
    'https://api.avax.network/ext/bc/C/rpc',
    'https://avalanche-c-chain-rpc.publicnode.com',
    'https://rpc.ankr.com/avalanche',
  ],
};

/** Free public Solana JSON-RPC endpoints (no key required). */
export const SOLANA_RPC_ENDPOINTS = [
  'https://solana-rpc.publicnode.com',
  'https://api.mainnet-beta.solana.com',
  'https://rpc.ankr.com/solana',
] as const;

/**
 * Bitcoin public REST APIs (no key required). We hit these read-only and only
 * need address summary fields (tx_count, balance, is_known_script_hash).
 *   - Blockstream Esplora            — https://blockstream.info/api
 *   - mempool.space (community)      — https://mempool.space/api
 */
export const BTC_API_ENDPOINTS = [
  'https://blockstream.info/api',
  'https://mempool.space/api',
] as const;

/**
 * OFAC sanctions JSON lists (auto-updated daily by the @0xB10C OSS pipeline).
 * Each list is a flat JSON array of address strings for that chain.
 */
export const OFAC_LIST_URLS: Readonly<Record<'eth' | 'sol' | 'btc', string>> = {
  eth: 'https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/sanctioned_addresses_ETH.json',
  sol: 'https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/sanctioned_addresses_SOL.json',
  btc: 'https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/sanctioned_addresses_BTC.json',
};

/** 24 hours in ms — fresh cache TTL. */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
/** 7 days — how long we keep "stale" cached reports as a fallback when GoPlus is slow / down. */
export const STALE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** 5 minutes — short TTL for "unknown" reports created from network failures, so we retry soon. */
export const UNKNOWN_CACHE_TTL_MS = 5 * 60 * 1000;
/** Per-request HTTP timeout for any single upstream. Aborts cleanly and lets the orchestrator fall back. */
export const FETCH_TIMEOUT_MS = 9000;
/** Per-request HTTP timeout for the on-chain RPC race (very fast, ~100-300ms typical). */
export const RPC_TIMEOUT_MS = 2500;
/** Maximum retries on transient failures (timeouts, 5xx). 0 = none, since multiple sources already give redundancy. */
export const FETCH_MAX_RETRIES = 1;
/** Initial backoff between retries (doubled each retry). */
export const FETCH_RETRY_BACKOFF_MS = 600;
/**
 * How long the reputation orchestrator waits for the (potentially slow) GoPlus
 * call before returning a partial report built from on-chain data alone.
 * If GoPlus arrives later, the cache is upgraded so the next scan is full.
 */
export const GOPLUS_SOFT_WAIT_MS = 6500;
/** Soft in-memory cache size cap. */
export const MEMORY_CACHE_MAX = 500;
/** Max addresses sent to GoPlus per batched call. */
export const GOPLUS_BATCH_SIZE = 25;
/** Debounce window for DOM mutation rescans (ms). */
export const SCAN_DEBOUNCE_MS = 350;
/** Minimum delay between background-network calls (ms). */
export const REQUEST_THROTTLE_MS = 250;

export const STORAGE_KEYS = {
  settings: 'warb.settings',
  stats: 'warb.stats',
  recent: 'warb.recent',
  cachePrefix: 'warb.cache.',
} as const;

export const RECENT_SCAN_LIMIT = 50;

export const DEFAULT_SETTINGS: ExtensionSettings = {
  enabled: true,
  autoScan: true,
  notifications: true,
  theme: 'dark',
  badgeSize: 'md',
  tooltipPosition: 'auto',
  scanFrequencyMs: SCAN_DEBOUNCE_MS,
};

export const FLAG_LIBRARY: Record<RiskFlag, SecurityFlag> = {
  phishing: {
    id: 'phishing',
    label: 'Phishing',
    description: 'Address is associated with phishing campaigns or scam sites.',
    severity: 'high',
  },
  blacklist: {
    id: 'blacklist',
    label: 'Blacklisted',
    description: 'Reported on community / vendor blacklists.',
    severity: 'high',
  },
  malicious: {
    id: 'malicious',
    label: 'Malicious Contract',
    description: 'Has deployed or interacted with malicious contracts.',
    severity: 'high',
  },
  honeypot: {
    id: 'honeypot',
    label: 'Honeypot Linked',
    description: 'Linked to honeypot tokens — funds typically cannot be sold.',
    severity: 'high',
  },
  mixer: {
    id: 'mixer',
    label: 'Mixer Activity',
    description: 'Interacts with coin-mixing / tumbler services.',
    severity: 'medium',
  },
  sanctioned: {
    id: 'sanctioned',
    label: 'Sanctioned',
    description: 'Listed on sanctions registries (e.g. OFAC).',
    severity: 'high',
  },
  fake_token: {
    id: 'fake_token',
    label: 'Fake Token Issuer',
    description: 'Issues counterfeit tokens impersonating real projects.',
    severity: 'high',
  },
  cybercrime: {
    id: 'cybercrime',
    label: 'Cybercrime',
    description: 'Tied to cybercrime operations.',
    severity: 'high',
  },
  money_laundering: {
    id: 'money_laundering',
    label: 'Money Laundering',
    description: 'Linked to money-laundering activity.',
    severity: 'high',
  },
  darkweb: {
    id: 'darkweb',
    label: 'Darkweb Activity',
    description: 'Has on-chain transactions linked to darkweb services.',
    severity: 'medium',
  },
  financial_crime: {
    id: 'financial_crime',
    label: 'Financial Crime',
    description: 'Reported in financial-crime databases.',
    severity: 'high',
  },
  stealing_attack: {
    id: 'stealing_attack',
    label: 'Drainer / Theft',
    description: 'Used in wallet-drainer or theft attacks.',
    severity: 'high',
  },
  low_reputation: {
    id: 'low_reputation',
    label: 'Low Reputation',
    description: 'Suspicious patterns or low on-chain reputation.',
    severity: 'low',
  },
  contract_unverified: {
    id: 'contract_unverified',
    label: 'Unverified Contract',
    description: 'Contract source code is not verified — caution recommended.',
    severity: 'low',
  },
};

export const BADGE_SIZE_PX: Record<NonNullable<ExtensionSettings['badgeSize']>, number> = {
  sm: 14,
  md: 18,
  lg: 22,
};

/** DOM attribute used to mark a node as already-processed by the scanner. */
export const PROCESSED_ATTR = 'data-warb-processed';
export const BADGE_CLASS = 'warb-badge';
export const BADGE_HOST_CLASS = 'warb-host';
export const TOOLTIP_CLASS = 'warb-tooltip';
export const PANEL_CLASS = 'warb-panel';
