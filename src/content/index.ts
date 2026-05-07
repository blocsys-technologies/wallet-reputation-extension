/**
 * Content script entry — runs on every page (host_permissions: <all_urls>).
 *
 * 1. Loads settings from background.
 * 2. Scans the DOM for wallet addresses.
 * 3. Injects color-coded badges with hover tooltip + click side-panel.
 * 4. Listens for runtime messages (settings updates, OPEN_PANEL).
 */

import { sendMessage, onMessage } from '@/services/messaging';
import { renderPanel, closePanel } from './panel';
import { injectLoadingBadge, updateBadge, removeAllBadges } from './badge';
import { startScanner, type ScanHit } from './scanner';
import type { ExtensionSettings, ReputationReport, RuntimeResponse, WalletAddress } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { isExtensionContext } from '@/utils/helpers';

interface PendingState {
  hosts: HTMLElement[];
  inflight: boolean;
}

const pending = new Map<WalletAddress, PendingState>();
const reportCache = new Map<WalletAddress, ReputationReport>();
let scannerHandle: ReturnType<typeof startScanner> | null = null;
let currentSettings: ExtensionSettings = DEFAULT_SETTINGS;

if (isExtensionContext()) {
  bootstrap().catch((e) => console.warn('[WARB] bootstrap failed', e));
}

async function bootstrap(): Promise<void> {
  const settingsRes = await sendMessage<ExtensionSettings>({ type: 'GET_SETTINGS' });
  currentSettings = settingsRes.ok ? settingsRes.data : DEFAULT_SETTINGS;
  if (!currentSettings.enabled || !currentSettings.autoScan) return;

  scannerHandle = startScanner({
    settings: currentSettings,
    onHits: handleHits,
  });

  onMessage(async (msg): Promise<RuntimeResponse<unknown>> => {
    if (msg.type === 'OPEN_PANEL') {
      const cached = reportCache.get(msg.address);
      if (cached) {
        renderPanel(cached);
      } else {
        const res = await sendMessage<ReputationReport>({ type: 'GET_REPORT', address: msg.address });
        if (res.ok) {
          reportCache.set(msg.address, res.data);
          renderPanel(res.data);
        }
      }
      return { ok: true, data: null };
    }
    if (msg.type === 'TOGGLE_ENABLED') {
      if (!msg.enabled) {
        scannerHandle?.dispose();
        scannerHandle = null;
        removeAllBadges();
        closePanel();
      } else if (!scannerHandle) {
        scannerHandle = startScanner({ settings: currentSettings, onHits: handleHits });
      }
      return { ok: true, data: null };
    }
    return { ok: true, data: null };
  });
}

function handleHits(hits: ScanHit[]): void {
  const newAddresses: WalletAddress[] = [];
  for (const hit of hits) {
    const host = injectLoadingBadge(hit.textNode, hit.address, currentSettings.badgeSize);
    if (!host) continue;
    const state = pending.get(hit.address);
    if (state) {
      state.hosts.push(host);
      // Already cached?
      const cached = reportCache.get(hit.address);
      if (cached) {
        applyReport(cached);
      }
    } else {
      pending.set(hit.address, { hosts: [host], inflight: true });
      newAddresses.push(hit.address);
    }
  }
  for (const addr of newAddresses) {
    void requestReport(addr);
  }
}

async function requestReport(address: WalletAddress): Promise<void> {
  try {
    const res = await sendMessage<ReputationReport>({ type: 'CHECK_ADDRESS', address });
    if (res.ok) {
      reportCache.set(address, res.data);
      applyReport(res.data);
    } else {
      console.warn('[WARB] report failed for', address, res.error);
    }
  } finally {
    const state = pending.get(address);
    if (state) state.inflight = false;
  }
}

function applyReport(report: ReputationReport): void {
  const state = pending.get(report.address);
  if (!state) return;
  for (const host of state.hosts) {
    updateBadge(host, report, currentSettings, {
      onClick: (addr) => {
        const cached = reportCache.get(addr as WalletAddress);
        if (cached) renderPanel(cached);
      },
    });
  }
}
