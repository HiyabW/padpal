/**
 * @fileoverview Route constants and a navigate function usable outside React components.
 */

import type { NavigateOptions, To } from 'react-router-dom';

/** Shared route paths for App shell and navigation. */
export const ROUTES = {
  SIGN_IN: '/',
  SURVEY: '/survey',
  FEED: '/feed',
  ROOMS: '/rooms',
  CHAT: '/chat',
  VIEW_PROFILE: '/viewProfile',
} as const;

/**
 * Routes reachable while signed out.
 */
export const AUTH_ROUTES = [ROUTES.SIGN_IN, ROUTES.SURVEY];

/**
 * Signature of React Router's navigate function.
 */
type AppNavigateFn = (to: To, options?: NavigateOptions) => void;

/** Registered from App so non-React modules can navigate without full page reloads. */
let navigateFn: AppNavigateFn | null = null;

/**
 * Registers (or clears) the router's navigate function; called from App.
 * @param fn - Navigate function, or null on unmount.
 */
export function setAppNavigate(fn: AppNavigateFn | null): void {
  navigateFn = fn;
}

/**
 * Navigates with the router when registered, else with a full page load.
 * @param to - Destination.
 * @param options - Router navigate options.
 */
export function appNavigate(to: To, options?: NavigateOptions): void {
  if (navigateFn) {
    navigateFn(to, options);
    return;
  }
  window.location.assign(typeof to === 'string' ? to : String(to));
}