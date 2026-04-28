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

// UI zoom handling – default to 125% for everyone
export function initZoom(scale: number = 1.25) {
  // Prefer CSS zoom where supported (Chromium); fallback to transform for others
  try {
    if ('zoom' in (document.body.style as any)) {
      (document.body.style as any).zoom = String(scale);
    } else {
      const root = document.documentElement as HTMLElement;
      root.style.transformOrigin = '0 0';
      root.style.transform = `scale(${scale})`;
      // Compensate layout width to avoid horizontal scrollbars
      root.style.width = `${(100 / scale).toFixed(4)}%`;
      root.style.height = `${(100 / scale).toFixed(4)}%`;
    }
  } catch {
    // no-op if environment disallows
  }
}
