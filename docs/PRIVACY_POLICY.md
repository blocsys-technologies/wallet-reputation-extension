# Privacy Policy — Wallet Address Reputation Badge

**Last updated:** _to be filled in upon publication._

This policy explains what data the **Wallet Address Reputation Badge** browser
extension ("the Extension") processes, why, and how it is stored. The Extension
is developed and maintained by **Blocsys** ([blocsys.com](https://blocsys.com)).

We follow a strict **privacy-first, security-first** model. The Extension is a
**frontend-only MVP**: there is no Blocsys-operated backend that the Extension
sends data to.

---

## 1. Data we do NOT collect

- We do **not** collect, store, or sell any personal information.
- We do **not** track wallet ownership.
- We do **not** track which websites you visit.
- We do **not** track your IP address.
- We do **not** use cookies, fingerprinting, or analytics SDKs.
- We do **not** sell, share, or monetize user data in any form.

---

## 2. Data the Extension processes locally

When you visit a webpage, the Extension:

1. **Detects** Ethereum-style wallet addresses visible in the page text using a
   regular expression. This happens entirely on your device.
2. **Caches** reputation results in `chrome.storage.local` for up to **24 hours**
   so the same address does not trigger repeated lookups.
3. **Stores** non-identifying aggregate counters (total scans, safe / caution /
   risk counts) and a short list of recent scans (address, verdict, timestamp)
   in `chrome.storage.local` so the popup dashboard can show useful stats.
4. **Stores your settings** (enable / disable, theme, badge size, scan frequency,
   tooltip position, notifications) in `chrome.storage.sync` so they roam between
   the browsers you sign in to.

All of this data lives on your device. You can erase every byte at any time:

- Open the popup and click **Clear cache & stats**, or
- Remove the Extension from `chrome://extensions`.

---

## 3. Data sent to third parties

To compute reputation verdicts, the Extension sends a single HTTPS GET request
per uncached address to the public **GoPlus Security API**:

- Endpoint: `https://api.gopluslabs.io/api/v1/address_security/{address}?chain_id=1`
- Data sent: only the wallet address being checked.
- Data NOT sent: your IP-derived identity, your wallet address (unless that
  exact address is what is being looked up because it appears on the page),
  the URL of the page, or any account / personal information.

We may also resolve `*.eth` ENS names via the public ENSIdeas resolver
(`https://api.ensideas.com/ens/resolve/{name}`).

GoPlus and ENSIdeas have their own privacy practices, available on their
respective websites. We have no control over those services.

---

## 4. Permissions explained

| Permission        | Why it is requested                                                          |
| ----------------- | ---------------------------------------------------------------------------- |
| `storage`         | Cache reputation reports locally and persist your settings.                  |
| `activeTab`       | Inject badges into the current page when you trigger an action.              |
| `scripting`       | Run the content script that finds and decorates wallet addresses.            |
| `notifications`   | Show a Chrome notification when a high-risk wallet is detected.              |
| `contextMenus`    | Add the "Check Wallet Reputation" right-click entry for selected addresses.  |
| `<all_urls>`      | The Extension must work on every webpage you visit, by design.               |

Permissions are used **only** for the purposes above. Nothing is silently
exfiltrated from your browser.

---

## 5. Children

The Extension is not directed at children under 13. We do not knowingly
collect data from children.

---

## 6. Changes to this policy

We may update this policy from time to time. Updates will be reflected on the
official policy page at
[https://blocsys.com/privacy-policy](https://blocsys.com/privacy-policy)
with a new "last updated" date.

---

## 7. Contact

For privacy questions, please contact us via
[https://blocsys.com/contact](https://blocsys.com/contact).
