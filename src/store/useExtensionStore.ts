import { create } from 'zustand';
import type { DashboardStats, ExtensionSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { sendMessage } from '@/services/messaging';

interface ExtensionStoreState {
  settings: ExtensionSettings;
  stats: DashboardStats;
  loading: boolean;
  error?: string;
  /** Initial fetch from background. Safe to call multiple times. */
  hydrate: () => Promise<void>;
  saveSettings: (next: Partial<ExtensionSettings>) => Promise<void>;
  toggleEnabled: (enabled: boolean) => Promise<void>;
  refresh: () => Promise<void>;
  clearCache: () => Promise<void>;
}

const emptyStats: DashboardStats = {
  totalScanned: 0,
  safe: 0,
  caution: 0,
  risk: 0,
  recent: [],
};

export const useExtensionStore = create<ExtensionStoreState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  stats: emptyStats,
  loading: false,

  async hydrate() {
    set({ loading: true, error: undefined });
    try {
      const [settingsRes, statsRes] = await Promise.all([
        sendMessage<ExtensionSettings>({ type: 'GET_SETTINGS' }),
        sendMessage<DashboardStats>({ type: 'GET_STATS' }),
      ]);
      const settings = settingsRes.ok ? settingsRes.data : DEFAULT_SETTINGS;
      const stats = statsRes.ok ? statsRes.data : emptyStats;
      set({ settings, stats, loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : 'hydrate failed' });
    }
  },

  async saveSettings(next) {
    const merged: ExtensionSettings = { ...get().settings, ...next };
    set({ settings: merged });
    const res = await sendMessage<ExtensionSettings>({
      type: 'SAVE_SETTINGS',
      settings: merged,
    });
    if (!res.ok) {
      set({ error: res.error });
    } else {
      set({ settings: res.data });
    }
  },

  async toggleEnabled(enabled) {
    set({ settings: { ...get().settings, enabled } });
    await sendMessage({ type: 'TOGGLE_ENABLED', enabled });
  },

  async refresh() {
    const res = await sendMessage<DashboardStats>({ type: 'GET_STATS' });
    if (res.ok) set({ stats: res.data });
  },

  async clearCache() {
    const res = await sendMessage<DashboardStats>({ type: 'CLEAR_CACHE' });
    if (res.ok) set({ stats: res.data });
  },
}));
