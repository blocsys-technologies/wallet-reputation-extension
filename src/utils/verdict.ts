import type {
  GoPlusAddressSecurityResult,
  ReputationReport,
  Verdict,
  SecurityFlag,
  WalletAddress,
  RiskFlag,
  OnChainInfo,
  AddressChain,
} from '@/types';
import { FLAG_LIBRARY } from './constants';

/** Boolean coercion for GoPlus '1' / '0' / undefined fields. */
function isTrue(v: '0' | '1' | undefined): boolean {
  return v === '1';
}

interface RiskWeights {
  flag: RiskFlag;
  weight: number;
}

const HIGH_RISK_WEIGHTS: RiskWeights[] = [
  { flag: 'phishing', weight: 60 },
  { flag: 'blacklist', weight: 55 },
  { flag: 'malicious', weight: 50 },
  { flag: 'honeypot', weight: 50 },
  { flag: 'sanctioned', weight: 70 },
  { flag: 'cybercrime', weight: 50 },
  { flag: 'money_laundering', weight: 50 },
  { flag: 'fake_token', weight: 45 },
  { flag: 'stealing_attack', weight: 65 },
  { flag: 'financial_crime', weight: 45 },
];

const MEDIUM_RISK_WEIGHTS: RiskWeights[] = [
  { flag: 'mixer', weight: 25 },
  { flag: 'darkweb', weight: 25 },
  { flag: 'low_reputation', weight: 12 },
  { flag: 'contract_unverified', weight: 8 },
];

interface RawFlagsState {
  phishing: boolean;
  blacklist: boolean;
  malicious: boolean;
  honeypot: boolean;
  sanctioned: boolean;
  cybercrime: boolean;
  money_laundering: boolean;
  fake_token: boolean;
  stealing_attack: boolean;
  financial_crime: boolean;
  mixer: boolean;
  darkweb: boolean;
  isContract: boolean;
  unverified: boolean;
}

const EMPTY_FLAGS: RawFlagsState = {
  phishing: false,
  blacklist: false,
  malicious: false,
  honeypot: false,
  sanctioned: false,
  cybercrime: false,
  money_laundering: false,
  fake_token: false,
  stealing_attack: false,
  financial_crime: false,
  mixer: false,
  darkweb: false,
  isContract: false,
  unverified: false,
};

function extractFlags(r: GoPlusAddressSecurityResult): RawFlagsState {
  const maliciousCount = parseInt(r.number_of_malicious_contracts_created || '0', 10);
  return {
    phishing: isTrue(r.phishing_activities),
    blacklist: isTrue(r.blacklist_doubt),
    malicious: maliciousCount > 0 || isTrue(r.fake_standard_interface) || isTrue(r.malicious_mining_activities),
    honeypot: isTrue(r.honeypot_related_address),
    sanctioned: isTrue(r.sanctioned),
    cybercrime: isTrue(r.cybercrime),
    money_laundering: isTrue(r.money_laundering),
    fake_token: isTrue(r.fake_token) || isTrue(r.fake_kyc),
    stealing_attack: isTrue(r.stealing_attack) || isTrue(r.blackmail_activities),
    financial_crime: isTrue(r.financial_crime),
    mixer: isTrue(r.mixer),
    darkweb: isTrue(r.darkweb_transactions),
    isContract: isTrue(r.contract_address),
    unverified: false,
  };
}

function buildFlags(state: RawFlagsState): SecurityFlag[] {
  const flags: SecurityFlag[] = [];
  for (const { flag } of HIGH_RISK_WEIGHTS) {
    if (state[flag as keyof RawFlagsState]) flags.push(FLAG_LIBRARY[flag]);
  }
  for (const { flag } of MEDIUM_RISK_WEIGHTS) {
    if (flag === 'low_reputation' || flag === 'contract_unverified') continue;
    if (state[flag as keyof RawFlagsState]) flags.push(FLAG_LIBRARY[flag]);
  }
  return flags;
}

function computeRiskScore(state: RawFlagsState): number {
  let score = 0;
  for (const { flag, weight } of HIGH_RISK_WEIGHTS) {
    if (state[flag as keyof RawFlagsState]) score += weight;
  }
  for (const { flag, weight } of MEDIUM_RISK_WEIGHTS) {
    if (flag === 'low_reputation' || flag === 'contract_unverified') continue;
    if (state[flag as keyof RawFlagsState]) score += weight;
  }
  return Math.min(100, Math.max(0, Math.round(score)));
}

function pickVerdict(score: number, state: RawFlagsState): Verdict {
  const hardRed =
    state.phishing ||
    state.blacklist ||
    state.malicious ||
    state.honeypot ||
    state.sanctioned ||
    state.stealing_attack ||
    state.fake_token;
  if (hardRed || score >= 50) return 'risk';
  if (state.mixer || state.darkweb || state.cybercrime || state.money_laundering || state.financial_crime || score >= 20) {
    return 'caution';
  }
  return 'safe';
}

function buildReason(state: RawFlagsState, verdict: Verdict): string {
  if (verdict === 'risk') {
    if (state.phishing) return 'Reported in active phishing campaigns.';
    if (state.honeypot) return 'Linked to honeypot tokens — high theft risk.';
    if (state.stealing_attack) return 'Used in wallet-drainer / theft attacks.';
    if (state.blacklist) return 'Address is on community / vendor blacklists.';
    if (state.sanctioned) return 'Address is on sanctions registries (e.g. OFAC).';
    if (state.malicious) return 'Has deployed or interacted with malicious contracts.';
    if (state.fake_token) return 'Issues counterfeit / impersonation tokens.';
    return 'Multiple high-severity security flags detected.';
  }
  if (verdict === 'caution') {
    if (state.mixer) return 'Has on-chain interaction with coin-mixing services.';
    if (state.darkweb) return 'Has transactions linked to darkweb activity.';
    if (state.money_laundering) return 'Linked to money-laundering activity.';
    if (state.cybercrime) return 'Tied to cybercrime operations.';
    return 'Suspicious patterns or low reputation signals detected.';
  }
  return 'No significant security issues found.';
}

function buildRecommendation(verdict: Verdict): string {
  switch (verdict) {
    case 'risk':
      return 'Do NOT send funds. This address shows strong indicators of fraud or theft. Verify the recipient through an official, trusted channel.';
    case 'caution':
      return 'Proceed carefully. Some risk signals were detected — double-check the recipient and consider sending a small test transaction first.';
    case 'safe':
      return 'No major issues detected. Always confirm the address out-of-band before high-value transfers.';
    default:
      return 'Reputation could not be determined. Verify through official channels.';
  }
}

function decorateWithOnChain(
  base: ReputationReport,
  onchain: OnChainInfo | null,
): ReputationReport {
  if (!onchain) return base;
  return {
    ...base,
    isContract: base.isContract || onchain.isContract,
    contractType: onchain.isContract ? 'contract' : 'eoa',
    onchain,
  };
}

/**
 * Build a chain-appropriate "reason" string for the on-chain-only verdict
 * branch (no GoPlus, no threat-intel hit). Chain-specific language keeps the
 * tooltip readable for non-developers.
 */
function buildOnChainReason(chain: AddressChain, onchain: OnChainInfo): string {
  const tx = onchain.txCount.toLocaleString();
  if (chain === 'bitcoin') {
    if (onchain.txCount === 0) return 'On-chain: fresh Bitcoin address (0 transactions).';
    return onchain.isContract
      ? `On-chain: P2SH script address with ${tx} transactions.`
      : `On-chain: Bitcoin address with ${tx} transactions.`;
  }
  if (chain === 'solana') {
    if (onchain.txCount === 0) return 'On-chain: fresh Solana account (0 signatures).';
    return onchain.isContract
      ? `On-chain: Solana program with ${tx}+ signatures.`
      : `On-chain: active Solana account with ${tx}+ signatures.`;
  }
  // EVM
  if (onchain.isContract) {
    return `On-chain: ${onchain.txCount > 0 ? 'active' : 'new'} contract.`;
  }
  return onchain.txCount > 0
    ? `On-chain: wallet with ${tx} transactions.`
    : 'On-chain: fresh wallet (0 transactions).';
}

export interface BuildReportInput {
  address: WalletAddress;
  chain: AddressChain;
  ens?: string;
  /** GoPlus security data. May be `null` if the call timed out / failed. */
  goplus?: GoPlusAddressSecurityResult | null;
  /** On-chain info from public RPC. May be `null` if the call failed. */
  onchain?: OnChainInfo | null;
  source?: ReputationReport['source'];
  chainId: number;
  lastChecked: number;
}

/**
 * Build a reputation report from any combination of (GoPlus, on-chain) signals.
 *
 *   - Both available  → full verdict with security flags.
 *   - GoPlus only     → full verdict (legacy behavior).
 *   - On-chain only   → "preliminary" report; verdict capped at `caution` and
 *                       reason explains that security data is being fetched.
 *   - Neither         → use `buildUnknownReport`.
 */
export function buildReputationReport(input: BuildReportInput): ReputationReport {
  const { address, chain, ens, goplus, onchain, chainId, lastChecked } = input;

  if (goplus) {
    const state = extractFlags(goplus);
    const flags = buildFlags(state);
    const riskScore = computeRiskScore(state);
    const verdict = pickVerdict(riskScore, state);
    const base: ReputationReport = {
      address,
      chain,
      ens,
      chainId,
      verdict,
      riskScore,
      reason: buildReason(state, verdict),
      contractType: state.isContract ? 'contract' : 'eoa',
      flags,
      honeypot: state.honeypot,
      phishing: state.phishing,
      blacklist: state.blacklist,
      malicious: state.malicious,
      isContract: state.isContract,
      recommendation: buildRecommendation(verdict),
      lastChecked,
      source: input.source ?? 'goplus',
    };
    return decorateWithOnChain(base, onchain ?? null);
  }

  if (onchain) {
    const reason = buildOnChainReason(chain, onchain);
    const state: RawFlagsState = { ...EMPTY_FLAGS, isContract: onchain.isContract };
    const onchainVerdict: Verdict = onchain.txCount === 0 ? 'caution' : 'safe';
    const base: ReputationReport = {
      address,
      chain,
      ens,
      chainId,
      verdict: onchainVerdict,
      riskScore: onchainVerdict === 'caution' ? 18 : 5,
      reason,
      contractType: onchain.isContract ? 'contract' : 'eoa',
      flags: buildFlags(state),
      honeypot: false,
      phishing: false,
      blacklist: false,
      malicious: false,
      isContract: onchain.isContract,
      recommendation:
        onchainVerdict === 'caution'
          ? 'This is a new/empty address on-chain. Verify the recipient through an official channel before sending funds.'
          : 'No on-chain red flags detected. Always confirm the address out-of-band before high-value transfers.',
      lastChecked,
      source: input.source ?? 'partial',
    };
    return decorateWithOnChain(base, onchain);
  }

  return buildUnknownReport(address, chainId, chain, ens);
}

/** Build a neutral, "unknown" report — used when every upstream call has failed. */
export function buildUnknownReport(
  address: WalletAddress,
  chainId: number,
  chain: AddressChain,
  ens?: string,
): ReputationReport {
  return {
    address,
    chain,
    ens,
    chainId,
    verdict: 'unknown',
    riskScore: 0,
    reason: 'Reputation data is currently unavailable.',
    contractType: 'unknown',
    flags: [],
    honeypot: false,
    phishing: false,
    blacklist: false,
    malicious: false,
    isContract: false,
    recommendation: 'Reputation could not be determined. Verify through official channels.',
    lastChecked: Date.now(),
    source: 'goplus',
  };
}
