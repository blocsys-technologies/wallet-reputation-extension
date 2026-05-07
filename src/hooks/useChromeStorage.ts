import { useEffect, useState } from 'react';
import { isExtensionContext } from '@/utils/helpers';

type Area = 'sync' | 'local';

/**
 * React hook that mirrors a chrome.storage value into component state.
 * Read-only — write through the dedicated services.
 */
export function useChromeStorage<T>(area: Area, key: string, fallback: T): T {
  const [value, setValue] = useState<T>(fallback);

  useEffect(() => {
    if (!isExtensionContext()) return;
    let cancelled = false;
    void chrome.storage[area].get(key).then((data) => {
      if (cancelled) return;
      const v = (data[key] as T | undefined) ?? fallback;
      setValue(v);
    });
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      changedArea: chrome.storage.AreaName,
    ): void => {
      if (changedArea !== area) return;
      if (changes[key]) {
        const next = (changes[key].newValue as T | undefined) ?? fallback;
        setValue(next);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => {
      cancelled = true;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, [area, key, fallback]);

  return value;
}
