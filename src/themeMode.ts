export const THEME_STORAGE_KEY = 'padpal-theme';
export const THEME_EVENT = 'padpal-theme';

let localRevision = 0;

export type ThemeMode = 'dark' | 'light';

export function normalizeTheme(value: unknown): ThemeMode {
  return value === 'light' ? 'light' : 'dark';
}

export function readStoredTheme(): ThemeMode {
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

export function themeRevision(): number {
  return localRevision;
}

export function applyTheme(mode: unknown): ThemeMode {
  const next = normalizeTheme(mode);
  localRevision += 1;
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Private browsing can block storage; this tab still updates.
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
  return next;
}

export function applyServerTheme(mode: unknown, revisionAtRequest: number): void {
  if (revisionAtRequest !== localRevision) return;
  if (mode !== 'light' && mode !== 'dark') return;
  applyTheme(mode);
}
