"use client";

import { useTheme, ThemePreference } from '@/context/ThemeContext';

/** Header button: switches between light and dark (an explicit choice, not "system"). */
export function ThemeToggle() {
  const { isDark, setPreference } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      onClick={() => setPreference(isDark ? 'light' : 'dark')}
      className="p-2 rounded-md hover:bg-blue-500 bg-blue-600/40 transition-colors"
      aria-label={label}
      title={label}
    >
      {isDark ? (
        // Sun
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        // Moon
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Settings control: System / Light / Dark. */
export function ThemeSelect() {
  const { preference, setPreference } = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-md bg-gray-100 dark:bg-slate-800 p-1">
      {OPTIONS.map(({ value, label }) => {
        const selected = preference === value;
        return (
          <button
            key={value}
            role="radio"
            aria-checked={selected}
            onClick={() => setPreference(value)}
            className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
              selected
                ? 'bg-white text-gray-900 shadow-sm dark:bg-slate-600 dark:text-white'
                : 'text-gray-700 hover:text-gray-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
