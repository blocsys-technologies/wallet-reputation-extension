# Landing Page Structure — `blocsys.com/wallet-address-reputation-badge`

A copy-pasteable, SEO-friendly outline for the product page. All anchors use
absolute URLs to `blocsys.com` so internal CMS routing stays portable.

---

## Page metadata

```html
<title>Wallet Address Reputation Badge — Caller ID for Crypto Wallets | Blocsys</title>
<meta
  name="description"
  content="A privacy-first Chrome extension that flags scam, phishing, and honeypot wallet addresses inline on every webpage. Powered by GoPlus Security. Built by Blocsys."
/>
<meta name="keywords" content="wallet reputation, crypto scam, ethereum security, phishing detection, honeypot detection, web3, blocsys, goplus" />
<meta property="og:title" content="Wallet Address Reputation Badge — Caller ID for Crypto Wallets" />
<meta property="og:description" content="Real-time inline trust badges for every Ethereum wallet address on the web. By Blocsys." />
<meta property="og:image" content="https://blocsys.com/assets/wallet-reputation-badge-og.png" />
<meta property="og:url" content="https://blocsys.com/wallet-address-reputation-badge" />
<link rel="canonical" href="https://blocsys.com/wallet-address-reputation-badge" />
```

JSON-LD schema:

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Wallet Address Reputation Badge",
  "applicationCategory": "BrowserApplication",
  "operatingSystem": "Chrome",
  "publisher": { "@type": "Organization", "name": "Blocsys", "url": "https://blocsys.com" },
  "url": "https://blocsys.com/wallet-address-reputation-badge",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
}
```

---

## 1. Hero

- H1: **Caller ID for Crypto Wallets**
- Sub: One glance is enough — Wallet Reputation Badge overlays a real-time
  trust verdict on every Ethereum address you see on the web.
- Primary CTA: **Add to Chrome** → Chrome Web Store URL
- Secondary CTA: **See how it works** → anchor to `#how-it-works`

Hero visual: animated GIF / Lottie of an Etherscan transaction page where the
green / amber / red badges fade in beside three different addresses.

## 2. Trust strip

Logos: GoPlus Security · Etherscan · OpenSea · Uniswap · Discord · X — "works
on every site that shows wallet addresses."

## 3. The problem

- _42 characters between you and a drainer._
- Real-world examples: signature phishing, address poisoning, look-alike ENS,
  copy-paste hijack malware.

## 4. The solution (3-up grid)

- **Detect** — every wallet address on every page, automatically.
- **Verify** — GoPlus Security API + Blocsys verdict engine.
- **Decide** — green / amber / red badge inline. Hover for the why.

## 5. Features (`#how-it-works`)

- Real-time inline badges
- Hover tooltip with full security breakdown
- Side panel for the deep dive
- Right-click "Check Wallet Reputation"
- ENS support (`*.eth`)
- Chrome notifications for high-risk wallets
- Popup dashboard with stats and recent scans
- Granular options (theme, badge size, scan frequency)
- 24h local cache, no tracking

## 6. Screenshots / video

Four to five screenshots from `docs/SCREENSHOT_IDEAS.md`. Optional 30-second
walkthrough video.

## 7. Security & privacy

- No personal data collection
- No wallet ownership tracking
- No analytics SDKs
- Local cache only, 24h TTL
- Manifest V3, CSP-compliant, no `eval`, sanitized DOM injection
- Link → `https://blocsys.com/privacy-policy`

## 8. FAQ (rich snippet candidates)

```
Q: Does this extension see my wallet?
A: No. It only inspects wallet addresses already visible on the page. It does
   not connect to any wallet, sign anything, or read your keys.

Q: Where does the data come from?
A: From the public GoPlus Security API. ENS names are resolved through the
   public ENSIdeas resolver. No other third parties are contacted.

Q: Does it slow my browser down?
A: No. The DOM scan is debounced and uses a TreeWalker. Reports are cached
   locally for 24 hours.

Q: Which chains are supported?
A: Ethereum mainnet at launch. Multi-chain support is on the roadmap.

Q: Is it free?
A: Yes — completely free during the launch window.

Q: Is it open source?
A: It is developed and maintained by Blocsys. Roadmap collaboration: contact us.
```

## 9. Final CTA

H2: **Send safer. Browse safer. Add Wallet Reputation Badge to Chrome.**

Primary: Chrome Web Store install button. Secondary: "Talk to Blocsys" → contact.

## 10. Footer

Standard Blocsys footer with links to: Home · Products · Privacy · Contact.

---

## SEO checklist

- [ ] H1 contains the primary keyword ("Wallet Reputation Badge")
- [ ] Meta description ≤ 155 chars
- [ ] All images have alt text (e.g. `alt="green safe wallet reputation badge on Etherscan"`)
- [ ] FAQPage JSON-LD present for FAQ section
- [ ] Canonical URL set
- [ ] Internal link to `/privacy-policy` and `/contact`
- [ ] OG image served from blocsys.com
- [ ] Page weight under 250 KB excluding hero video
- [ ] Lighthouse Performance / SEO ≥ 95
