// src/lib/theme.ts
export type Theme = 'light' | 'dark';
const KEY = 'theme';

export function getSavedTheme(): Theme | null {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : null;
}

export function getSystemTheme(): Theme {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme; // <html data-theme="dark" />
  localStorage.setItem(KEY, theme);
}

export function initTheme() {
  const t = getSavedTheme() ?? getSystemTheme();
  applyTheme(t);
}

export function toggleTheme(): Theme {
  const current = (document.documentElement.dataset.theme as Theme) || getSystemTheme();
  const next: Theme = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}
