/**
 * @fileoverview Tests for the feature flag and experiment hooks.
 */

import { act, render, screen } from '@testing-library/react';
import { pickVariant, useExperiment, useFeatureFlag } from './experiments';
import { readFlag, subscribeToFlags } from './posthog';

jest.mock('./posthog', () => ({
  readFlag: jest.fn(),
  subscribeToFlags: jest.fn(),
}));

const mockReadFlag = readFlag as jest.Mock;
const mockSubscribe = subscribeToFlags as jest.Mock;

/**
 * Renders the experiment variant and a boolean flag.
 * @returns Test markup.
 */
function Probe() {
  const variant = useExperiment('feed-copy', ['control', 'test'] as const, 'control');
  const enabled = useFeatureFlag('new-thing');
  return (
    <p>
      {variant}:{String(enabled)}
    </p>
  );
}

describe('analytics/experiments', () => {
  let flags: Record<string, string | boolean | undefined>;
  let listeners: Array<() => void>;

  beforeEach(() => {
    flags = {};
    listeners = [];
    mockReadFlag.mockImplementation((key: string) => flags[key]);
    mockSubscribe.mockImplementation((listener: () => void) => {
      listeners.push(listener);
      return () => {};
    });
  });

  test('pickVariant accepts known variants and falls back otherwise', () => {
    const variants = ['control', 'test'] as const;
    expect(pickVariant('test', variants, 'control')).toBe('test');
    expect(pickVariant('other', variants, 'control')).toBe('control');
    expect(pickVariant(true, variants, 'control')).toBe('control');
    expect(pickVariant(undefined, variants, 'control')).toBe('control');
  });

  test('renders the fallback until flags load, then the assigned variant', () => {
    render(<Probe />);
    expect(screen.getByText('control:false')).toBeInTheDocument();

    flags = { 'feed-copy': 'test', 'new-thing': true };
    act(() => listeners.forEach((listener) => listener()));
    expect(screen.getByText('test:true')).toBeInTheDocument();
  });

  test('a multivariate flag counts as on unless it is control', () => {
    flags = { 'new-thing': 'control' };
    const { unmount } = render(<Probe />);
    expect(screen.getByText('control:false')).toBeInTheDocument();
    unmount();

    flags = { 'new-thing': 'variant-b' };
    render(<Probe />);
    expect(screen.getByText('control:true')).toBeInTheDocument();
  });
});
