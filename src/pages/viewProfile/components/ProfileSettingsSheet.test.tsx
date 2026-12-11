import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProfileSettingsSheet from './ProfileSettingsSheet';
import { apiFetch } from '../../../api/client';

jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ clearUser: jest.fn() }),
}));

jest.mock('../../../api/client', () => ({
  apiFetch: jest.fn(),
  ApiError: class ApiError extends Error {},
}));

jest.mock('../../onboarding/steps/CityStep', () => () => null);
jest.mock('../../onboarding/steps/MoveInStep', () => () => null);
jest.mock('./identity/IdentityVerifyFlow', () => () => null);

const apiFetchMock = apiFetch as jest.Mock;

describe('profile match preferences', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  test('lists living preferences above account settings and saves a choice', async () => {
    const onUserUpdated = jest.fn();
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          email: 'heyabw@gmail.com',
          cleanlinessPreferences: 'Very Important',
        },
      }),
    });

    render(
      <ProfileSettingsSheet
        open
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
        onUserUpdated={onUserUpdated}
      />
    );

    const match = screen.getByRole('heading', { name: 'Match preferences' });
    const account = screen.getByRole('heading', { name: 'Your account' });
    expect(
      match.compareDocumentPosition(account) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cleanliness/ })).toHaveTextContent('Not set');
    expect(screen.getByRole('button', { name: /Guests/ })).toHaveTextContent('Not set');
    expect(screen.getByRole('button', { name: /Smoking/ })).toHaveTextContent('Not set');
    expect(screen.getByRole('button', { name: /Pets/ })).toHaveTextContent('Not set');
    expect(document.querySelector('.is-menu-entered')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Cleanliness/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Very Important' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save cleanliness' }));

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    expect(apiFetchMock).toHaveBeenCalledWith('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ cleanlinessPreferences: 'Very Important' }),
    });
    await waitFor(() =>
      expect(onUserUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ cleanlinessPreferences: 'Very Important' })
      )
    );
  });

  test('covers the page immediately when opened from a deep link', () => {
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
      />
    );

    const sheet = document.querySelector('.pp-profile-settings__sheet--menu');
    expect(sheet).toBeTruthy();
    expect(document.querySelector('.pp-profile-settings.is-menu-entered')).toBeTruthy();
    expect(document.querySelector('.pp-profile-settings.is-menu-instant')).toBeTruthy();
  });
});
