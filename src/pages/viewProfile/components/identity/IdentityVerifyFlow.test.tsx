import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import IdentityVerifyFlow from './IdentityVerifyFlow';

describe('IdentityVerifyFlow', () => {
  test('explains the selfie and ID steps before opening the camera', () => {
    render(<IdentityVerifyFlow verified={false} onVerified={() => undefined} />);
    expect(
      screen.getByText(/compare them on this phone and don’t keep the photos/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take photo' })).not.toBeInTheDocument();
  });

  test('shows a confirmed state when the account is already verified', () => {
    render(<IdentityVerifyFlow verified onVerified={() => undefined} />);
    expect(screen.getByText(/you’re verified/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
  });

  test('opens the selfie camera after Continue', async () => {
    const stop = jest.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: jest.fn().mockResolvedValue({
          getTracks: () => [{ stop }],
        }),
      },
    });
    HTMLMediaElement.prototype.play = jest.fn().mockResolvedValue(undefined);

    render(<IdentityVerifyFlow verified={false} onVerified={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Take photo' })).toBeEnabled();
    });
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument();
  });
});
