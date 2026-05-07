import type { ExtensionSettings, WalletAddress } from '@/types';
import {
  BTC_ADDRESS_REGEX,
  ETH_ADDRESS_REGEX,
  PROCESSED_ATTR,
  SOL_ADDRESS_REGEX,
} from '@/utils/constants';
import { debounce, normalizeAddress } from '@/utils/helpers';

const IGNORED_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE',
  'TITLE', 'META', 'LINK', 'SVG', 'CANVAS', 'OBJECT', 'EMBED',
]);

export interface ScanHit {
  address: WalletAddress;
  textNode: Text;
}

export type ScannerHandler = (hits: ScanHit[]) => void;

function shouldSkip(node: Node): boolean {
  if (!(node instanceof Element)) return false;
  if (IGNORED_TAGS.has(node.tagName)) return true;
  if (node.classList.contains('warb-host') || node.classList.contains('warb-badge') || node.classList.contains('warb-tooltip') || node.classList.contains('warb-panel')) return true;
  if (node.closest('[contenteditable=""], [contenteditable="true"]')) return true;
  return false;
}

/**
 * Walk the DOM under `root` collecting wallet-address hits in unprocessed text nodes.
 */
export function findAddressesIn(root: Node): ScanHit[] {
  const hits: ScanHit[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node: Node): number {
      const t = node as Text;
      const parent = t.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.hasAttribute(PROCESSED_ATTR)) return NodeFilter.FILTER_REJECT;
      if (shouldSkip(parent)) return NodeFilter.FILTER_REJECT;
      const text = t.nodeValue ?? '';
      // Cheapest possible early-exits before running any regex.
      // Shortest accepted address is a 26-char Bitcoin legacy P2PKH ("1...").
      if (text.length < 26) return NodeFilter.FILTER_SKIP;
      const hasEvm = text.includes('0x');
      const hasBtcLegacy = /[13][1-9A-HJ-NP-Za-km-z]{25}/.test(text);
      const hasBtcBech32 = text.includes('bc1');
      const hasBase58 = /[1-9A-HJ-NP-Za-km-z]{32,44}/.test(text);
      if (!hasEvm && !hasBtcLegacy && !hasBtcBech32 && !hasBase58) return NodeFilter.FILTER_SKIP;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    const t = cur as Text;
    const text = t.nodeValue ?? '';
    ETH_ADDRESS_REGEX.lastIndex = 0;
    SOL_ADDRESS_REGEX.lastIndex = 0;
    BTC_ADDRESS_REGEX.lastIndex = 0;
    const matches: string[] = [];
    const ethMatches = text.match(ETH_ADDRESS_REGEX);
    const btcMatches = text.match(BTC_ADDRESS_REGEX);
    const solMatches = text.match(SOL_ADDRESS_REGEX);
    if (ethMatches) matches.push(...ethMatches);
    // Bitcoin BEFORE Solana — both share the base58 alphabet, so a "1Abc…" or
    // "3Xyz…" string would otherwise be eaten by SOL_ADDRESS_REGEX.
    if (btcMatches) matches.push(...btcMatches);
    if (solMatches) matches.push(...solMatches);
    if (matches.length === 0) continue;
    const seen = new Set<string>();
    for (const raw of matches) {
      const addr = normalizeAddress(raw);
      if (!addr || seen.has(addr)) continue;
      seen.add(addr);
      hits.push({ address: addr, textNode: t });
    }
    // Mark parent as processed; we won't re-walk text nodes whose parent already has a badge sibling.
    if (t.parentElement) t.parentElement.setAttribute(PROCESSED_ATTR, '1');
  }
  return hits;
}

export interface ScannerOptions {
  settings: ExtensionSettings;
  onHits: ScannerHandler;
}

interface ScannerHandle {
  dispose: () => void;
  scanAll: () => void;
}

/**
 * Start a debounced MutationObserver-driven scanner.
 * Re-emits hits as the DOM changes (SPA navigations, infinite scroll, etc.).
 */
export function startScanner({ settings, onHits }: ScannerOptions): ScannerHandle {
  const queue = new Set<Node>();

  const flush = debounce(() => {
    if (queue.size === 0) return;
    const targets = Array.from(queue);
    queue.clear();
    const hits: ScanHit[] = [];
    for (const t of targets) {
      try {
        const found = findAddressesIn(t);
        hits.push(...found);
      } catch (e) {
        // Ignore individual subtree failures — they should never break the page.
        console.warn('[WARB] scan error', e);
      }
    }
    if (hits.length > 0) onHits(hits);
  }, settings.scanFrequencyMs);

  const observer = new MutationObserver((records: MutationRecord[]) => {
    for (const r of records) {
      if (r.type === 'childList') {
        r.addedNodes.forEach((n) => {
          if (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) {
            queue.add(n);
          }
        });
      } else if (r.type === 'characterData' && r.target.parentNode) {
        queue.add(r.target.parentNode);
      }
    }
    flush();
  });

  // Initial full scan.
  const scanAll = (): void => {
    queue.add(document.body);
    flush();
  };
  scanAll();

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  // Listen for SPA history changes (Twitter/X, Etherscan, OpenSea all SPA-route).
  const onSpaNav = (): void => {
    document.querySelectorAll(`[${PROCESSED_ATTR}]`).forEach((n) => n.removeAttribute(PROCESSED_ATTR));
    scanAll();
  };
  window.addEventListener('popstate', onSpaNav);
  // Also detect pushState/replaceState (SPAs commonly rewrite history).
  const origPush = history.pushState;
  const origReplace = history.replaceState;
  history.pushState = function patchedPushState(...args: Parameters<History['pushState']>) {
    const r = origPush.apply(this, args);
    setTimeout(onSpaNav, 50);
    return r;
  };
  history.replaceState = function patchedReplaceState(...args: Parameters<History['replaceState']>) {
    const r = origReplace.apply(this, args);
    setTimeout(onSpaNav, 50);
    return r;
  };

  return {
    scanAll,
    dispose(): void {
      observer.disconnect();
      flush.cancel();
      window.removeEventListener('popstate', onSpaNav);
      history.pushState = origPush;
      history.replaceState = origReplace;
    },
  };
}
