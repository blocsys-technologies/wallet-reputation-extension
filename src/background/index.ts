/**
 * Background service worker (Manifest V3).
 *
 * Responsibilities:
 *   - Single source of truth for chrome.storage and GoPlus calls (content scripts
 *     and popup/options pages all talk to it via runtime messages).
 *   - Show desktop notifications when high-risk wallets are detected.
 *   - Provide a context-menu entry "Check Wallet Reputation".
 */

import { onMessage } from '@/services/messaging';
import {
  fetchReputation,
  resolveEnsToAddress,
} from '@/services/reputation';
import {
  clearAllCacheAndStats,
  settingsStore,
  statsStore,
} from '@/services/storage';
import type {
  ExtensionSettings,
  ReputationReport,
  RuntimeResponse,
  RuntimeMessage,
  WalletAddress,
} from '@/types';
import { BRAND, DEFAULT_SETTINGS } from '@/utils/constants';
import { errorMessage, isEnsName, normalizeAddress } from '@/utils/helpers';

const CONTEXT_MENU_ID = 'warb-check-wallet';

// --- Lifecycle -------------------------------------------------------------

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await settingsStore.load();
  await settingsStore.save(settings);
  ensureContextMenu();
});

chrome.runtime.onStartup.addListener(() => {
  ensureContextMenu();
});

function ensureContextMenu(): void {
  try {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: CONTEXT_MENU_ID,
        title: 'Check Wallet Reputation',
        contexts: ['selection'],
      });
    });
  } catch (e) {
    console.warn('[WARB] failed to create context menu', e);
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !info.selectionText) return;
  const candidate = info.selectionText.trim();
  let addr: WalletAddress | null = normalizeAddress(candidate);
  if (!addr && isEnsName(candidate)) {
    addr = await resolveEnsToAddress(candidate);
  }
  if (!addr || !tab?.id) return;
  const report = await safeFetch(addr, candidate, tab.url);
  await statsStore.record(report, tab.url);
  if (report.verdict === 'risk') {
    await notifyHighRisk(report);
  }
  // Send "open panel" event into the active tab so the content script renders the side panel.
  void chrome.tabs.sendMessage(tab.id, {
    type: 'OPEN_PANEL',
    address: addr,
  } satisfies RuntimeMessage);
});

// --- Message router --------------------------------------------------------

async function safeFetch(
  address: WalletAddress,
  ensCandidate?: string,
  pageUrl?: string,
): Promise<ReputationReport> {
  const ens = ensCandidate && isEnsName(ensCandidate) ? ensCandidate : undefined;
  return fetchReputation(address, { ens, pageUrl });
}

async function notifyHighRisk(report: ReputationReport): Promise<void> {
  const settings = await settingsStore.load();
  if (!settings.notifications) return;
  try {
    chrome.notifications.create(`warb-${report.address}`, {
      type: 'basic',
      title: 'Warning: High-risk wallet detected',
      message: `${report.ens ?? report.address}\n${report.reason}`,
      iconUrl: chrome.runtime.getURL('src/assets/icons/extension-logo.png'),
      priority: 2,
      contextMessage: BRAND.developer,
    });
  } catch (e) {
    console.warn('[WARB] notification failed', e);
  }
}

onMessage(async (msg, sender): Promise<RuntimeResponse<unknown>> => {
  try {
    switch (msg.type) {
      case 'CHECK_ADDRESS':
      case 'GET_REPORT': {
        const addr = normalizeAddress(msg.address);
        if (!addr) return { ok: false, error: 'Invalid address' };
        const report = await safeFetch(
          addr,
          msg.type === 'CHECK_ADDRESS' ? msg.ens : undefined,
          sender.tab?.url,
        );
        const url = sender.tab?.url;
        await statsStore.record(report, url);
        if (report.verdict === 'risk') {
          await notifyHighRisk(report);
        }
        return { ok: true, data: report };
      }
      case 'CLEAR_CACHE': {
        await clearAllCacheAndStats();
        return { ok: true, data: await statsStore.load() };
      }
      case 'GET_SETTINGS': {
        const s = await settingsStore.load();
        return { ok: true, data: s };
      }
      case 'SAVE_SETTINGS': {
        const merged: ExtensionSettings = { ...DEFAULT_SETTINGS, ...msg.settings };
        await settingsStore.save(merged);
        // Broadcast to all tabs so content scripts can react immediately.
        const tabs = await chrome.tabs.query({});
        for (const t of tabs) {
          if (t.id == null) continue;
          void chrome.tabs.sendMessage(t.id, {
            type: 'TOGGLE_ENABLED',
            enabled: merged.enabled,
          } satisfies RuntimeMessage).catch(() => undefined);
        }
        return { ok: true, data: merged };
      }
      case 'TOGGLE_ENABLED': {
        const cur = await settingsStore.load();
        const next: ExtensionSettings = { ...cur, enabled: msg.enabled };
        await settingsStore.save(next);
        return { ok: true, data: next };
      }
      case 'GET_STATS': {
        return { ok: true, data: await statsStore.load() };
      }
      case 'CONTEXT_CHECK': {
        const addr = normalizeAddress(msg.address);
        if (!addr) return { ok: false, error: 'Invalid address' };
        return { ok: true, data: await safeFetch(addr) };
      }
      case 'OPEN_PANEL': {
        // No-op at the background; this is consumed by content scripts.
        return { ok: true, data: null };
      }
      default: {
        const _exhaustive: never = msg;
        return { ok: false, error: `Unhandled message: ${JSON.stringify(_exhaustive)}` };
      }
    }
  } catch (e) {
    return { ok: false, error: errorMessage(e) };
  }
});
