/**
 * @fileoverview React hooks for PostHog feature flags and A/B experiments.
 *
 * To run an experiment: create it in PostHog (Experiments → New, feature flag key such as
 * `feed-intro-copy`, variants `control` and `test`, goal metric such as `matched`), then branch
 * on the variant:
 *
 * ```tsx
 * const variant = useExperiment('feed-intro-copy', ['control', 'test'], 'control');
 * return variant === 'test' ? <NewIntro /> : <Intro />;
 * ```
 *
 * The fallback renders until flags load, when analytics is off, and for unknown variants, so
 * the control experience must always work on its own. Reading the flag records the exposure.
 */

import { useCallback, useSyncExternalStore } from 'react';
import { readFlag, subscribeToFlags } from './posthog';

/**
 * Narrows a raw flag value to one of the expected variants.
 * @param value - Raw flag value.
 * @param variants - Allowed variant keys.
 * @param fallback - Variant to use when the value is missing or unknown.
 * @returns A variant from `variants`, or the fallback.
 */
export function pickVariant<V extends string>(
  value: string | boolean | undefined,
  variants: readonly V[],
  fallback: V
): V {
  return typeof value === 'string' && (variants as readonly string[]).includes(value)
    ? (value as V)
    : fallback;
}

/**
 * Subscribes a component to one flag's raw value.
 * @param key - Flag key.
 * @returns The raw flag value, undefined before flags load.
 */
function useFlagValue(key: string): string | boolean | undefined {
  const getSnapshot = useCallback(() => readFlag(key), [key]);
  return useSyncExternalStore(subscribeToFlags, getSnapshot, getSnapshot);
}

/**
 * Whether a boolean feature flag is on for the current user.
 * @param key - Flag key.
 * @returns True only when the flag is on (false while loading or when analytics is off).
 */
export function useFeatureFlag(key: string): boolean {
  const value = useFlagValue(key);
  return value === true || (typeof value === 'string' && value !== 'control');
}

/**
 * The current user's variant in a multivariate experiment.
 * @param key - Experiment feature flag key.
 * @param variants - Variant keys the code handles.
 * @param fallback - Variant shown while loading, when analytics is off or for unknown values.
 * @returns The variant to render.
 */
export function useExperiment<V extends string>(
  key: string,
  variants: readonly V[],
  fallback: V
): V {
  return pickVariant(useFlagValue(key), variants, fallback);
}
