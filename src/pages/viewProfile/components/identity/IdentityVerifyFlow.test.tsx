import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import IdentityVerifyFlow from './IdentityVerifyFlow';

const mockApiFetch = jest.fn();

jest.mock('../../../../api/client', () => ({
  ApiError: class ApiError extends Error {},
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe('IdentityVerifyFlow', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    window.history.replaceState({}, '', '/viewProfile');
  });

  test('sends the person to Stripe instead of opening a camera', async () => {
    const assign = jest.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, assign },
    });
    mockApiFetch.mockResolvedValue({
      json: async () => ({ url: 'https://verify.stripe.com/start/vs_test' }),
    });

    render(<IdentityVerifyFlow verified={false} onVerified={() => undefined} />);
    expect(screen.getByText(/Stripe checks a government ID/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take photo' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('https://verify.stripe.com/start/vs_test');
    });
    expect(mockApiFetch).toHaveBeenCalledWith('/auth/identity/session', {
      method: 'POST',
      body: JSON.stringify({}),
    });

    Object.defineProperty(window, 'location', { configurable: true, value: original });
  });

  test('shows a confirmed state when the account is already verified', () => {
    render(<IdentityVerifyFlow verified onVerified={() => undefined} />);
    expect(screen.getByText(/you’re verified/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
  });

  test('polls after returning from Stripe', async () => {
    window.history.replaceState({}, '', '/viewProfile?settings=1&identity=return');
    const onVerified = jest.fn();
    mockApiFetch.mockResolvedValue({
      json: async () => ({
        user: { isVerified: true, identityVerifiedAt: '2026-12-11T00:00:00.000Z' },
      }),
    });

    render(<IdentityVerifyFlow verified={false} onVerified={onVerified} />);
    await waitFor(() => {
      expect(onVerified).toHaveBeenCalledWith({
        isVerified: true,
        identityVerified: true,
        verificationStatus: 'complete',
        identityVerifiedAt: '2026-12-11T00:00:00.000Z',
      });
    });
    expect(mockApiFetch).toHaveBeenCalledWith('/auth/me');
  });
});
