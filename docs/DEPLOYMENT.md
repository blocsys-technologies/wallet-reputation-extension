# Deployment Guide

## 1. Local install (unpacked)

```bash
npm install
npm run build
```

1. Open `chrome://extensions` in Chrome / Brave / Edge.
2. Toggle **Developer mode** in the top-right.
3. Click **Load unpacked** and pick the `./dist` folder.
4. Pin the **Wallet Reputation Badge** icon to your toolbar.

> Tip: while iterating, run `npm run dev` and click the refresh icon on the
> extension card whenever the manifest or background changes.

---

## 2. Chrome Web Store deployment

### a) Pre-flight checklist

- [ ] `npm run type-check` passes with zero errors.
- [ ] `npm run lint` passes.
- [ ] `npm run build` produces a fully functional `./dist`.
- [ ] You have spot-tested the unpacked build across multi-chain contexts
      (for example: Etherscan/PolygonScan/Solscan, OpenSea, and X).
- [ ] You bumped `version` in both `package.json` and `manifest.json`.
- [ ] Privacy policy is published at `https://blocsys.com/privacy-policy`.
- [ ] Listing copy from `docs/CHROME_WEB_STORE.md` is reviewed.
- [ ] Screenshots from `docs/SCREENSHOT_IDEAS.md` are exported at 1280×800.

### b) Package the ZIP

```bash
npm run package
# → produces ./wallet-reputation-badge.zip
```

The script `cd dist && zip -r ../wallet-reputation-badge.zip .` keeps the
manifest at the ZIP root, which is what the Chrome Web Store expects.

### c) Submit

1. Sign in to the
   [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Click **New item** → upload `wallet-reputation-badge.zip`.
3. Fill in the listing using `docs/CHROME_WEB_STORE.md`:
   - Title, short description, full description
   - Category: **Productivity**
   - Language: English
   - Publisher Website: `https://blocsys.com`
   - Support URL: `https://blocsys.com/contact`
   - Privacy Policy: `https://blocsys.com/privacy-policy`
4. Upload the icon (`128×128`), promo tiles, and screenshots.
5. Justify each permission in the **Single purpose** + **Permissions justification**
   sections. (See template below.)
6. Submit for review.

### d) Permission justifications (copy-paste)

```
Single purpose:
  Detect wallet addresses across multiple chains (including EVM chains such as
  Ethereum/Polygon/Base and non-EVM chains such as Solana) on web pages, then
  display a real-time reputation verdict (Safe / Caution / High Risk) using
  public security and on-chain intelligence sources.

storage:
  Cache reputation reports for 24 hours and persist user preferences.

activeTab:
  Inject reputation badges into the active page when the user triggers a
  manual or contextual action.

scripting:
  Inject the content script that scans the DOM and displays badges.

notifications:
  Surface a Chrome notification when a high-risk wallet is detected (opt-in).

contextMenus:
  Add a "Check Wallet Reputation" right-click entry on selected text.

host_permissions: <all_urls>:
  The extension must work on every website the user visits — wallet
  addresses appear in social media, marketplaces, blogs, dashboards.
```

### e) Common review pitfalls

- Don't ship dead code paths that read more than the manifest declares.
- Make sure `content_security_policy.extension_pages` does **not** include
  `'unsafe-eval'` or `'unsafe-inline'`.
- Keep the listing copy aligned with what the extension actually does — no
  speculative claims about future features.

---

## 3. Versioning

We follow **SemVer** for the manifest:

- Patch (1.0.x) — bug fixes, copy tweaks.
- Minor (1.x.0) — new feature, backwards-compatible options.
- Major (x.0.0) — permission changes, breaking architecture changes.

Update both `package.json` and `manifest.json` together.

---

## 4. Auto-update channel

Once published, Chrome auto-updates the extension every few hours from the
Web Store. No CDN, no separate update XML required for MV3 store listings.

---

> Built with ❤ by [Blocsys](https://blocsys.com).
