# Future Scaling Architecture

The MVP is intentionally **frontend-only** to prove the product hypothesis with
zero infrastructure cost. Once usage validates the value, the architecture is
designed to grow without rewrites.

## 1. Backend tier (optional)

A thin Node + Fastify (or Cloudflare Workers) gateway that:

- Holds **vendor API keys** (GoPlus paid tier, Chainabuse, Etherscan, etc.)
- Aggregates **multiple sources** into a single reputation report.
- Provides **edge caching** (Cloudflare KV / Redis) for popular addresses.
- Adds **rate limiting** + **abuse protection** beyond what's possible in the
  client.

The Extension would simply switch its base URL to the Blocsys gateway. No code
changes inside the popup, options, or content script.

## 2. Multi-chain expansion

Today: Ethereum mainnet (`chain_id = 1`). The verdict engine is already chain-agnostic.
Roadmap: BNB Chain, Polygon, Arbitrum, Base, Optimism, Solana, Bitcoin (via
provider-specific adapters under `services/<chain>.ts`).

## 3. Community reporting

A "Report this wallet" action in the side panel that POSTs to a community
backend, gated by lightweight on-chain attestation (e.g. SIWE or Lens-style
signatures). Reports feed back into the verdict engine as a low-weight signal.

## 4. Analytics (privacy-respecting)

Aggregate, non-identifying telemetry only — daily active scans, hit rates per
verdict bucket, performance metrics — through self-hosted Plausible or
Counter-style analytics. Always opt-in.

## 5. Premium tier

- **Pro plan**: faster lookups, sanctions-list coverage, batch CSV scans,
  team dashboards, on-chain alerting.
- **Enterprise**: SOC2-grade SLA, private API quotas, single-tenant key management.
- **API monetization**: re-expose the aggregated reputation API to other Web3
  apps (wallets, DEXs, CEX onboarding, RWAs).

## 6. Smart-contract risk module

Plug an L2-deployed risk-oracle (Forta-style detection bots) into the verdict
engine to score new contracts in real time on top of the existing GoPlus signal.

## 7. Mobile

Wrap the existing content/popup logic in a React Native browser-extension
runtime (e.g. Kiwi Browser on Android, the upcoming iOS extension API) once
the core engine has matured.

---

For the latest roadmap, follow [blocsys.com](https://blocsys.com).
