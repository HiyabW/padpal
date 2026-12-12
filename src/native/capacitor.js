/**
 * @fileoverview Capacitor platform detection and native shell setup.
 */

import { Capacitor } from '@capacitor/core';

/**
 * True inside the iOS/Android app.
 */
export const isNativePlatform = Capacitor.isNativePlatform();
/**
 * Capacitor platform name: `ios`, `android` or `web`.
 */
export const nativePlatform = Capacitor.getPlatform();

/**
 * Initializes the native shell. Intentionally empty: no Capacitor plugins until SPM/API
 * alignment is fixed (capacitor#8333).
 */
export function initCapacitorNative() {}
