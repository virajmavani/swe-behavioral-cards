"use client";

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme';

/**
 * Runs in <head> before the page paints so the right theme shows immediately
 * instead of flashing light first. Keep in sync with resolve() below.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');var d=t==='dark'||((t!=='light')&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;

const resolve = (pref: ThemePreference) => pref === 'dark' || (pref === 'system' && systemPrefersDark());

interface ThemeContextType {
  preference: ThemePreference;
  isDark: boolean;
  setPreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [isDark, setIsDark] = useState(false);

  // Pick up the saved preference and the class the init script already applied.
  useEffect(() => {
    let saved: ThemePreference = 'system';
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      if (value === 'light' || value === 'dark') saved = value;
    } catch {
      // Storage unavailable (private mode etc.): fall back to the system setting.
    }
    setPreferenceState(saved);
    setIsDark(resolve(saved));
  }, []);

  // Apply the theme, and follow OS changes while on "system".
  useEffect(() => {
    const apply = () => {
      const dark = resolve(preference);
      document.documentElement.classList.toggle('dark', dark);
      setIsDark(dark);
    };
    apply();
    if (preference !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [preference]);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    try {
      if (pref === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      // Ignore: the choice still applies for this visit.
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ preference, isDark, setPreference }}>{children}</ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
