import type { NavigateOptions, To } from 'react-router-dom';

/** Shared route paths for App shell and navigation. */
export const ROUTES = {
  SIGN_IN: '/',
  SURVEY: '/survey',
  FEED: '/feed',
  ROOMS: '/rooms',
  CHAT: '/chat',
  VIEW_PROFILE: '/viewProfile',
  EDIT_PROFILE: '/editProfile',
} as const;

export const AUTH_ROUTES = [ROUTES.SIGN_IN, ROUTES.SURVEY];

type AppNavigateFn = (to: To, options?: NavigateOptions) => void;

/** Registered from App so non-React modules can navigate without full page reloads. */
let navigateFn: AppNavigateFn | null = null;

export function setAppNavigate(fn: AppNavigateFn | null): void {
  navigateFn = fn;
}

export function appNavigate(to: To, options?: NavigateOptions): void {
  if (navigateFn) {
    navigateFn(to, options);
    return;
  }
  window.location.assign(typeof to === 'string' ? to : String(to));
}