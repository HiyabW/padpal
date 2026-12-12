/**
 * @fileoverview Shared profile links (KAN-166): builds the public URL people share and routes
 * iOS universal links into the app. The native AppDelegate calls `window.__padpalOpenUrl`.
 */

import type { NavigateFunction } from 'react-router-dom';
import { ROUTES } from '../navigation';

/** Public origin for shared links; the native shell's own origin is capacitor://localhost. */
export const PUBLIC_WEB_ORIGIN = 'https://padpal-web.vercel.app';

const LINK_HOSTS = new Set([new URL(PUBLIC_WEB_ORIGIN).host]);
const LINK_PATHS = new Set<string>([ROUTES.VIEW_PROFILE]);

declare global {
  interface Window {
    __padpalOpenUrl?: (url: string) => boolean;
  }
}

/**
 * Origin to put in shared links.
 * @param isNative - Whether the app runs inside the Capacitor shell.
 * @returns The public web origin in the native app, else the current origin.
 */
export function shareOrigin(isNative: boolean): string {
  if (isNative || typeof window === 'undefined') return PUBLIC_WEB_ORIGIN;
  return window.location.origin;
}

/**
 * Public link to a profile.
 * @param profileId - The profile's user id (or email fallback).
 * @param isNative - Whether the app runs inside the Capacitor shell.
 * @returns An absolute `/viewProfile?id=` URL.
 */
export function profileShareUrl(profileId: string, isNative: boolean): string {
  return `${shareOrigin(isNative)}${ROUTES.VIEW_PROFILE}?id=${encodeURIComponent(profileId)}`;
}

/**
 * Maps an opened universal link to an in-app path.
 * @param rawUrl - The URL iOS handed to the app.
 * @returns The path and query to navigate to, or null when the link isn't one we route.
 */
export function universalLinkToPath(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !LINK_HOSTS.has(url.host)) return null;
  const path = url.pathname.replace(/\/+$/, '');
  if (!LINK_PATHS.has(path)) return null;
  return `${path}${url.search}`;
}

/**
 * Exposes `window.__padpalOpenUrl` so the native shell can hand over universal links.
 * @param navigate - Router navigate function used for in-app routing.
 * @returns A cleanup that removes the handler if it is still the registered one.
 */
export function registerUniversalLinkHandler(navigate: NavigateFunction): () => void {
  /**
   * Routes one universal link; unknown links are ignored.
   * @param rawUrl - The URL iOS handed to the app.
   * @returns Always true, telling the native side the link was received.
   */
  const handler = (rawUrl: string) => {
    const path = universalLinkToPath(rawUrl);
    if (path) navigate(path);
    return true;
  };
  window.__padpalOpenUrl = handler;
  return () => {
    if (window.__padpalOpenUrl === handler) delete window.__padpalOpenUrl;
  };
}
