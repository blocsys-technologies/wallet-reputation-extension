# Wallet Address Reputation Badge

**Caller ID for Crypto Wallets** — a browser extension that overlays an instant
trust badge (Safe / Caution / High Risk) next to every Ethereum wallet address
you encounter on the web.

> Developed by **[Blocsys](https://blocsys.com)** — the Web3 security studio.
> Product page: [blocsys.com/wallet-address-reputation-badge](https://blocsys.com/wallet-address-reputation-badge)

![Wallet Reputation Badge — green safe, amber caution, red high risk](./src/assets/icons/icon-128.png)

---

## Features

- **Real-time wallet detection** on any webpage — Etherscan, OpenSea, Uniswap,
  X / Twitter, Discord, Telegram, DeFi apps, NFT marketplaces, blogs.
- **Inline trust badges** — glassmorphism, modern Web3 look, pulsing red glow
  for high-risk wallets.
- **Hover tooltip** with risk level, reason, contract type, security flags,
  honeypot status, phishing detection, last-checked time.
- **Click side panel** with the full security analysis and recommendation.
- **Right-click context menu** "Check Wallet Reputation" on any selected text.
- **High-risk Chrome notifications** so you never miss a critical warning.
- **Popup dashboard** — stats, recent scans, manual lookup, controls.
- **Options page** — granular settings (theme, badge size, tooltip position,
  scan frequency, notifications) + About section.
- **ENS support** — resolves `*.eth` names automatically.
- **24h local cache** (in-memory + `chrome.storage.local`) — fast, polite to APIs.
- **CSP-compliant**, no `eval`, no inline JS, sanitized DOM injection.

---

## Tech stack

- React 18 + TypeScript (strict)
- Vite 5 + `@crxjs/vite-plugin` for MV3 packaging
- Tailwind CSS 3 (dark-mode + glassmorphism design system)
- Zustand for state, Framer Motion for animation, Lucide for icons
- **One single API** for security data: [GoPlus Security](https://docs.gopluslabs.io/)

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Build the extension to ./dist
npm run build

# 3. Load it in Chrome
#    - Go to chrome://extensions
#    - Enable "Developer mode"
#    - Click "Load unpacked" and select the ./dist folder
```

### Development (HMR for popup / options)

```bash
npm run dev
```

This watches the source and rebuilds `./dist` automatically. Reload the
extension from `chrome://extensions` after manifest changes.

### Type-check / lint

```bash
npm run type-check
npm run lint
```

### Package for the Chrome Web Store

```bash
npm run package        # creates ./wallet-reputation-badge.zip
```

---

## Folder structure

```
src/
├── assets/icons/        # 16/32/48/128 PNG icons (auto-generated)
├── background/          # MV3 service worker (api, storage, notifications, ctx menu)
├── components/          # Reusable React UI (popup + options)
├── content/             # Content scripts (scanner, badge, panel, CSS)
├── hooks/               # React hooks (useReputation, useChromeStorage, useTheme)
├── options/             # Options + About page (React)
├── popup/               # Popup dashboard (React)
├── services/            # GoPlus client, storage layer, messaging bus
├── store/               # Zustand store
├── styles/              # Tailwind globals + design tokens
├── types/               # All TypeScript types — strict, no `any`
└── utils/               # Constants, helpers, sanitization, verdict engine
```

---

## How it works (architecture)

```
       webpage                         background sw                GoPlus API
  ┌─────────────────┐  CHECK_ADDRESS  ┌──────────────┐   GET /v1/   ┌────────────┐
  │ content script  │ ──────────────▶ │ message bus  │ ───────────▶ │ Address Sec│
  │  (TreeWalker +  │ ◀────────────── │  + cache     │ ◀─────────── │  endpoint  │
  │ MutationObserver)│   ReputationReport (memory + chrome.storage)  └────────────┘
  └────────┬────────┘                  └──────┬───────┘
           │ inject badge                     │
           ▼                                  ▼ (high-risk)
  ┌─────────────────┐                  ┌──────────────┐
  │ inline badge +  │                  │ chrome       │
  │ tooltip + panel │                  │ notifications│
  └─────────────────┘                  └──────────────┘
```

- The **content script** is plain TS for performance and CSP safety.
- The **popup / options pages** are React + Tailwind.
- All API + storage flows route through the **background service worker**, so
  caches are shared across tabs and there's a single rate-limiter.

---

## Privacy

We do not track wallet ownership. We do not collect personal data. Reputation
reports are cached locally on your device for 24 hours. The only outgoing
request is a query for the wallet address you encounter, sent to the GoPlus
Security API over HTTPS. See full policy → [blocsys.com/privacy-policy](https://blocsys.com/privacy-policy).

---

## Support

- Documentation: [blocsys.com/wallet-address-reputation-badge](https://blocsys.com/wallet-address-reputation-badge)
- Contact: [blocsys.com/contact](https://blocsys.com/contact)
- Privacy policy: [blocsys.com/privacy-policy](https://blocsys.com/privacy-policy)
- Issues / feature requests: please reach out via the contact page.

---

## Roadmap

See [`docs/FUTURE_SCALING.md`](./docs/FUTURE_SCALING.md) for the public roadmap
covering analytics, community reporting, premium subscriptions, and an
optional backend tier.

---

## License

MIT — © Blocsys.

---

> Built with ❤ by [Blocsys](https://blocsys.com).
