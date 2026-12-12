/**
 * @fileoverview Light/dark theme state: persisted in localStorage, applied to the document,
 * and broadcast with a window event. A revision counter stops stale server values from
 * overriding a newer local choice.
 */

/**
 * localStorage key for the chosen theme.
 */
export const THEME_STORAGE_KEY = 'padpal-theme';
/**
 * Window event fired with the new theme whenever it changes.
 */
export const THEME_EVENT = 'padpal-theme';

let localRevision = 0;

export type ThemeMode = 'dark' | 'light';

/**
 * Coerces any value to a theme, defaulting to dark.
 * @param value - Raw value.
 * @returns `light` or `dark`.
 */
export function normalizeTheme(value: unknown): ThemeMode {
  return value === 'light' ? 'light' : 'dark';
}

/**
 * Reads the saved theme.
 * @returns The saved theme, or dark when none or storage is blocked.
 */
export function readStoredTheme(): ThemeMode {
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

/**
 * Current local theme revision, captured before requesting the server's theme.
 * @returns The revision number.
 */
export function themeRevision(): number {
  return localRevision;
}

/**
 * Applies, saves and broadcasts a theme.
 * @param mode - Theme to apply (normalized).
 * @returns The applied theme.
 */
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

/**
 * Applies the server's saved theme unless the user changed it locally since the request began.
 * @param mode - Theme from the server.
 * @param revisionAtRequest - {@link themeRevision} when the request started.
 */
export function applyServerTheme(mode: unknown, revisionAtRequest: number): void {
  if (revisionAtRequest !== localRevision) return;
  if (mode !== 'light' && mode !== 'dark') return;
  applyTheme(mode);
}
