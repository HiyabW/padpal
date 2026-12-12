import type { NavigateFunction } from 'react-router-dom';
import { ROUTES } from '../navigation';

/** Public origin for links people share; the native shell's own origin is capacitor://localhost. */
export const PUBLIC_WEB_ORIGIN = 'https://padpal-web.vercel.app';

const LINK_HOSTS = new Set([new URL(PUBLIC_WEB_ORIGIN).host]);
const LINK_PATHS = new Set<string>([ROUTES.VIEW_PROFILE]);

declare global {
  interface Window {
    __padpalOpenUrl?: (url: string) => boolean;
  }
}

export function shareOrigin(isNative: boolean): string {
  if (isNative || typeof window === 'undefined') return PUBLIC_WEB_ORIGIN;
  return window.location.origin;
}

/** Maps an opened universal link to an in-app path, or null when it isn't one we route. */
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

/** Native AppDelegate calls window.__padpalOpenUrl; true means the link was received. */
export function registerUniversalLinkHandler(navigate: NavigateFunction): () => void {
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
