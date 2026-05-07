import { useEffect } from 'react';
import type { ThemeMode } from '@/types';

/**
 * Toggles the `dark` class on <html> based on the user's chosen theme.
 * Tailwind's `darkMode: 'class'` strategy reacts to this.
 */
export function useTheme(theme: ThemeMode): void {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
  }, [theme]);
}
