# Marketing Content Pack

Launch-day copy for Product Hunt, X / Twitter, LinkedIn, Medium, and Dev.to.
Naturally backlink to **https://blocsys.com** and the product page.

---

## 1. Product Hunt launch post

**Tagline:** Caller ID for Crypto Wallets.

**Description:**

```
Web3 has no native trust signal. The same 42-character string that holds
millions in DeFi looks identical to a wallet drainer.

Wallet Reputation Badge is a Chrome extension that automatically detects
every Ethereum wallet address on the page you're reading and shows a
glanceable Safe / Caution / High Risk badge inline next to it.

  🟢 Green   = no major issues
  🟡 Amber   = suspicious patterns
  🔴 Red     = phishing / honeypot / drainer / blacklist

Hover for full context, click for the deep-dive side panel, right-click any
selected address for an instant reputation lookup. ENS-aware, 24h local
cache, no tracking.

Powered by the GoPlus Security API. Built by the Blocsys Web3 security
studio. We hope it helps you ship — and send — safer.

→ https://blocsys.com/wallet-address-reputation-badge
```

**First comment from maker:**

```
Hey Product Hunt 👋

I'm part of the Blocsys team. We kept losing friends — and a few pre-seed
treasuries — to scams that boil down to "wrong address, signed too fast."

Wallet Reputation Badge is the smallest tool we could ship that fixes the
biggest hole: it adds a Caller ID layer to wallet addresses across the
entire web. No backend, no tracking, no analytics — just a green/amber/red
verdict overlaid on every address you see.

Happy to answer questions. More on the product page:
https://blocsys.com/wallet-address-reputation-badge
```

---

## 2. Twitter / X thread (10 tweets)

```
1/  Web3 has no Caller ID.

The same 42-character string that holds millions in DeFi looks identical to
a wallet drainer.

We just shipped a Chrome extension that fixes that. 👇

2/  Meet Wallet Reputation Badge — Caller ID for Crypto Wallets.

It auto-detects every Ethereum wallet address on every webpage and shows a
glanceable Safe / Caution / High Risk badge inline next to it.

3/  🟢 Green   = no major issues
🟡 Amber   = suspicious patterns
🔴 Red     = phishing / honeypot / drainer / blacklist

Hover → full breakdown.
Click → deep-dive side panel.

4/  Works on Etherscan, OpenSea, Uniswap, X, Discord, Telegram, NFT
marketplaces, DeFi dashboards, and any site that displays addresses.

If you can see a 0x… address, you can see its reputation.

5/  Right-click any address → "Check Wallet Reputation". Works on selected
text. Works on ENS names too (vitalik.eth → resolved → reputation in
~150ms from cache).

6/  How it works:
- Detect the address in the DOM.
- Hit the GoPlus Security API.
- Combine phishing, blacklist, honeypot, sanctions & drainer signals.
- Output a single 0–100 risk score → verdict badge.

7/  Privacy-first:
- No personal data collected.
- No analytics SDKs.
- No wallet-ownership tracking.
- 24h local cache, that's it.

8/  Built by the Blocsys Web3 Security team. Frontend-only MVP — Manifest
V3, React + TypeScript, CSP-compliant, no eval, sanitized DOM injection.

9/  Free during the launch window. Install it, share it with your DAO ops
folks, your treasury people, your degens.

🔗 https://blocsys.com/wallet-address-reputation-badge

10/ This is the smallest fix to the biggest hole in crypto UX.

If we save one treasury, the launch was worth it.

— @Blocsys
```

---

## 3. LinkedIn post

```
🛡  Today we're launching Wallet Reputation Badge — Caller ID for Crypto
Wallets.

Web3 has a UX problem you can quantify in basis points. Every transaction
in DeFi is irreversible, and the visual difference between a legitimate
treasury wallet and a drainer is exactly zero.

Wallet Reputation Badge is a privacy-first Chrome extension that overlays
a real-time trust verdict (Safe / Caution / High Risk) on every Ethereum
address visible in your browser — Etherscan, OpenSea, X, Discord, your
DeFi dashboard, anywhere.

The product is engineered as a frontend-only MVP: Manifest V3, no backend,
no analytics, no PII collected. Reputation data comes from the GoPlus
Security API; the verdict engine + UX layer are ours.

If you operate a treasury, run a DAO, or do OTC at scale, please install
it and share it with your team:

→ https://blocsys.com/wallet-address-reputation-badge

Built by the Blocsys Web3 Security team. Feedback welcome.
```

---

## 4. Medium article outline

**Title:** _"We built a Caller ID for crypto wallets — here's why every Web3
power-user should install it."_

```
1. Hook
   - The 42-character problem.
   - One mistyped/swapped address = irreversible loss.
   - Bridge attacks, phishing kits, drainers, honeypots.

2. The missing UX primitive
   - Web2 has Truecaller / Spam-Caller-ID / Gmail spam.
   - Web3 has nothing inline. Block explorers are after-the-fact.
   - Trust must live where users actually look — at the address.

3. Design principles
   - Glanceable: a single color signal beats long reports.
   - Inline: never make the user copy-paste.
   - Transparent: hover for the why; click for the deep dive.
   - Privacy-first: zero tracking; 24h local cache.

4. The architecture
   - Manifest V3 + content script + service worker + popup + options.
   - Single-source-of-truth background routes API + storage.
   - Verdict engine: weighted signals → 0–100 → safe/caution/risk.
   - GoPlus as the trust feed — why it's the right choice for an MVP.

5. What's next
   - Multi-chain (BNB, Polygon, Solana, Bitcoin).
   - Optional aggregator backend (Blocsys-operated, opt-in).
   - Community reporting layer with on-chain attestations.

6. Try it / contribute
   - Product page: https://blocsys.com/wallet-address-reputation-badge
   - Privacy: https://blocsys.com/privacy-policy
   - Get in touch: https://blocsys.com/contact
```

---

## 5. Dev.to article outline

**Title:** _"Building a privacy-first Chrome extension that adds reputation
to every Ethereum address on the web — Manifest V3, React, GoPlus."_

```
1. Why MV3 + a content-script-only architecture is enough for a security tool.
2. Detecting addresses fast: TreeWalker + MutationObserver + debouncing.
3. Defeating SPAs (Twitter / OpenSea push & replaceState patching).
4. Sanitized DOM injection — never use innerHTML on a host page.
5. The verdict engine: turning many GoPlus flags into a 0-100 score.
6. CSP-safe React popup + options page in the same Vite build with @crxjs.
7. Caching: in-memory + chrome.storage.local + 24h TTL.
8. Right-click context menu + chrome.notifications gotchas.
9. Open roadmap: backend gateway, multi-chain, community reports.
10. Repo & links — https://blocsys.com/wallet-address-reputation-badge
```
