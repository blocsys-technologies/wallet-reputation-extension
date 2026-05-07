import type {
  CacheEntry,
  EthereumAddress,
  ExtensionSettings,
  ReputationReport,
  ScanRecord,
  DashboardStats,
} from '@/types';
import {
  CACHE_TTL_MS,
  DEFAULT_SETTINGS,
  RECENT_SCAN_LIMIT,
  STALE_CACHE_TTL_MS,
  STORAGE_KEYS,
  MEMORY_CACHE_MAX,
} from '@/utils/constants';
import { isExtensionContext } from '@/utils/helpers';

const memCache = new Map<EthereumAddress, CacheEntry<ReputationReport>>();

/**
 * In-memory cache helpers (process-local; cleared on context unload).
 *
 * Two read modes:
 *   - get():      only returns FRESH entries (within ttl).
 *   - getStale(): returns the entry even if its fresh-ttl has expired, used as
 *                 a fallback when the upstream API is slow / unreachable.
 */
export const memoryCache = {
  get(address: EthereumAddress): ReputationReport | null {
    const hit = memCache.get(address);
    if (!hit) return null;
    if (hit.expiresAt < Date.now()) return null;
    return { ...hit.value, source: 'cache' };
  },
  getStale(address: EthereumAddress): ReputationReport | null {
    const hit = memCache.get(address);
    if (!hit) return null;
    return { ...hit.value, source: 'cache' };
  },
  set(address: EthereumAddress, value: ReputationReport, ttlMs: number = CACHE_TTL_MS): void {
    if (memCache.size >= MEMORY_CACHE_MAX) {
      const firstKey = memCache.keys().next().value;
      if (firstKey) memCache.delete(firstKey);
    }
    memCache.set(address, { value, expiresAt: Date.now() + ttlMs });
  },
  clear(): void {
    memCache.clear();
  },
};

const cacheKey = (a: EthereumAddress): string => `${STORAGE_KEYS.cachePrefix}${a}`;

/**
 * Persistent cache (chrome.storage.local). Falls back to no-op outside extension.
 *
 *   - get():      only returns FRESH entries (within ttl).
 *   - getStale(): returns the entry even if its fresh-ttl has expired (within
 *                 STALE_CACHE_TTL_MS), so we can show last-known data while a
 *                 fresh GoPlus call is in flight or after it has timed out.
 */
export const persistentCache = {
  async get(address: EthereumAddress): Promise<ReputationReport | null> {
    if (!isExtensionContext()) return null;
    const k = cacheKey(address);
    const data = await chrome.storage.local.get(k);
    const entry = data[k] as CacheEntry<ReputationReport> | undefined;
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) return null;
    return { ...entry.value, source: 'cache' };
  },
  async getStale(address: EthereumAddress): Promise<ReputationReport | null> {
    if (!isExtensionContext()) return null;
    const k = cacheKey(address);
    const data = await chrome.storage.local.get(k);
    const entry = data[k] as CacheEntry<ReputationReport> | undefined;
    if (!entry) return null;
    const ageMs = Date.now() - entry.value.lastChecked;
    if (ageMs > STALE_CACHE_TTL_MS) {
      // Too old to even use as a fallback — drop it.
      await chrome.storage.local.remove(k);
      return null;
    }
    return { ...entry.value, source: 'cache' };
  },
  async set(address: EthereumAddress, value: ReputationReport, ttlMs: number = CACHE_TTL_MS): Promise<void> {
    if (!isExtensionContext()) return;
    const entry: CacheEntry<ReputationReport> = { value, expiresAt: Date.now() + ttlMs };
    await chrome.storage.local.set({ [cacheKey(address)]: entry });
  },
  async clear(): Promise<void> {
    if (!isExtensionContext()) return;
    const all = await chrome.storage.local.get(null);
    const toRemove = Object.keys(all).filter((k) => k.startsWith(STORAGE_KEYS.cachePrefix));
    if (toRemove.length > 0) await chrome.storage.local.remove(toRemove);
  },
};

/**
 * Settings — persisted via chrome.storage.sync (so they roam between user devices).
 */
export const settingsStore = {
  async load(): Promise<ExtensionSettings> {
    if (!isExtensionContext()) return DEFAULT_SETTINGS;
    const data = await chrome.storage.sync.get(STORAGE_KEYS.settings);
    const stored = data[STORAGE_KEYS.settings] as Partial<ExtensionSettings> | undefined;
    return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  },
  async save(settings: ExtensionSettings): Promise<void> {
    if (!isExtensionContext()) return;
    await chrome.storage.sync.set({ [STORAGE_KEYS.settings]: settings });
  },
};

const emptyStats: DashboardStats = {
  totalScanned: 0,
  safe: 0,
  caution: 0,
  risk: 0,
  recent: [],
};

/**
 * Stats + recent scans — persisted to chrome.storage.local.
 */
export const statsStore = {
  async load(): Promise<DashboardStats> {
    if (!isExtensionContext()) return emptyStats;
    const data = await chrome.storage.local.get([STORAGE_KEYS.stats, STORAGE_KEYS.recent]);
    const stats = (data[STORAGE_KEYS.stats] as Partial<DashboardStats> | undefined) ?? {};
    const recent = (data[STORAGE_KEYS.recent] as ScanRecord[] | undefined) ?? [];
    return {
      totalScanned: stats.totalScanned ?? 0,
      safe: stats.safe ?? 0,
      caution: stats.caution ?? 0,
      risk: stats.risk ?? 0,
      recent,
    };
  },
  async record(report: ReputationReport, url?: string): Promise<DashboardStats> {
    const current = await statsStore.load();
    const isFresh = !current.recent.some(
      (r) => r.address === report.address && Date.now() - r.timestamp < 60_000,
    );
    if (!isFresh) return current;

    const countInTotals = report.source !== 'partial';
    const updated: DashboardStats = {
      totalScanned: current.totalScanned + (countInTotals ? 1 : 0),
      safe: current.safe + (countInTotals && report.verdict === 'safe' ? 1 : 0),
      caution: current.caution + (countInTotals && report.verdict === 'caution' ? 1 : 0),
      risk: current.risk + (countInTotals && report.verdict === 'risk' ? 1 : 0),
      recent: [
        {
          address: report.address,
          ens: report.ens,
          verdict: report.verdict,
          riskScore: report.riskScore,
          timestamp: report.lastChecked,
          url,
        },
        ...current.recent,
      ].slice(0, RECENT_SCAN_LIMIT),
    };

    if (isExtensionContext()) {
      await chrome.storage.local.set({
        [STORAGE_KEYS.stats]: {
          totalScanned: updated.totalScanned,
          safe: updated.safe,
          caution: updated.caution,
          risk: updated.risk,
        },
        [STORAGE_KEYS.recent]: updated.recent,
      });
    }
    return updated;
  },
  async clear(): Promise<DashboardStats> {
    if (isExtensionContext()) {
      await chrome.storage.local.remove([STORAGE_KEYS.stats, STORAGE_KEYS.recent]);
    }
    return emptyStats;
  },
};

/** Wipe all storage layers (cache, recent, stats). Settings preserved. */
export async function clearAllCacheAndStats(): Promise<void> {
  memoryCache.clear();
  await persistentCache.clear();
  await statsStore.clear();
}
