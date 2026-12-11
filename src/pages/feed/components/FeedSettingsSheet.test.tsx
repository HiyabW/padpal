import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FeedSettingsSheet from './FeedSettingsSheet';
import { apiFetch } from '../../../api/client';

jest.mock('../../onboarding/steps/CityStep', () => () => null);
jest.mock('../../onboarding/steps/GenderPrefsStep', () => () => null);
jest.mock('../../onboarding/steps/RangeStep', () => () => null);

jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    refreshUser: jest.fn(),
  }),
}));

jest.mock('../../../api/client', () => ({
  apiFetch: jest.fn(),
}));

describe('verified feed filter', () => {
  beforeEach(() => {
    (apiFetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({}),
    });
  });

  test('starts off, sits above the other filters, and saves the toggle', async () => {
    const onVerifiedOnlyChange = jest.fn();
    const { rerender } = render(
      <FeedSettingsSheet
        open
        onClose={() => undefined}
        verifiedOnly={false}
        onVerifiedOnlyChange={onVerifiedOnlyChange}
      />
    );

    const verified = screen.getByRole('button', { name: /Verified/ });
    const gender = screen.getByRole('button', { name: /Gender/ });
    expect(verified.compareDocumentPosition(gender) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(verified).toHaveAttribute('aria-pressed', 'false');
    expect(verified).not.toHaveClass('is-on');

    fireEvent.click(verified);
    await waitFor(() => {
      expect(onVerifiedOnlyChange).toHaveBeenCalledWith(true);
    });
    expect(apiFetch).toHaveBeenCalledWith('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ verifiedOnly: true }),
    });

    rerender(
      <FeedSettingsSheet
        open
        onClose={() => undefined}
        verifiedOnly
        onVerifiedOnlyChange={onVerifiedOnlyChange}
      />
    );
    const on = screen.getByRole('button', { name: /Verified/ });
    expect(on).toHaveAttribute('aria-pressed', 'true');
    expect(on).toHaveClass('is-on');
  });

  test('does not include move-in date', () => {
    render(<FeedSettingsSheet open onClose={() => undefined} />);

    expect(screen.queryByRole('button', { name: /Move-in date/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Gender/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Neighborhood/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Age range/ })).toBeInTheDocument();
    expect(screen.getByText(/Change your move-in date in profile settings/)).toBeInTheDocument();
  });
});
