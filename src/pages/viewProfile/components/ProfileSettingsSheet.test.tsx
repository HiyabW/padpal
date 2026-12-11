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

  test('socials panel uses Instagram bio-code and X OAuth', async () => {
    const assign = jest.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, assign },
    });

    apiFetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          code: 'pp-abc123',
          handle: 'padpal.ig',
          expiresAt: '2026-12-11T12:00:00.000Z',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          url: 'https://twitter.com/i/oauth2/authorize?client_id=x',
        }),
      });

    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="socials"
        onClose={() => undefined}
        user={{
          email: 'heyabw@gmail.com',
          socialConnections: { instagram: null, twitter: null },
        }}
      />
    );

    expect(screen.getByText(/Instagram no longer allows consumer OAuth/i)).toBeTruthy();
    expect(screen.queryByText(/TikTok/i)).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('@yourhandle'), {
      target: { value: 'padpal.ig' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Get bio code' }));

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith('/auth/social/instagram/bio/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: 'padpal.ig' }),
      })
    );
    await waitFor(() => expect(screen.getByText('pp-abc123')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Connect X' }));
    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith('/auth/social/twitter/start')
    );
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        'https://twitter.com/i/oauth2/authorize?client_id=x'
      )
    );

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  test('disconnect clears a verified Instagram connection', async () => {
    const onUserUpdated = jest.fn();
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          instagram: '',
          socialConnections: { instagram: null, twitter: null },
        },
      }),
    });

    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="socials"
        onClose={() => undefined}
        onUserUpdated={onUserUpdated}
        user={{
          email: 'heyabw@gmail.com',
          instagram: 'https://instagram.com/padpal.ig',
          socialConnections: {
            instagram: {
              handle: 'padpal.ig',
              profileUrl: 'https://instagram.com/padpal.ig',
              verifiedAt: '2026-12-11T00:00:00.000Z',
            },
            twitter: null,
          },
        }}
      />
    );

    expect(screen.getByText(/Verified @padpal.ig/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith('/auth/social/instagram', {
        method: 'DELETE',
      })
    );
    await waitFor(() =>
      expect(onUserUpdated).toHaveBeenCalledWith(
        expect.objectContaining({
          instagram: '',
          socialConnections: expect.objectContaining({ instagram: null }),
        })
      )
    );
  });

  test('filters the settings list from the search field', () => {
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
      />
    );

    const search = screen.getByRole('searchbox', { name: 'Search settings' });
    fireEvent.change(search, { target: { value: 'dark' } });

    expect(screen.getByRole('checkbox', { name: 'Dark mode' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Cleanliness/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Change email/ })).toBeNull();

    fireEvent.change(search, { target: { value: 'not a setting' } });
    expect(screen.getByText('No settings for “not a setting”.')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'Dark mode' })).toBeNull();

    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByRole('button', { name: /Cleanliness/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Change email/ })).toBeTruthy();
  });

  test('offers a Pinterest board at the top of settings and saves the link', async () => {
    const onUserUpdated = jest.fn();
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          email: 'heyabw@gmail.com',
          pinterestBoard: {
            url: 'https://www.pinterest.com/padpal/mood-board/',
            name: 'Roommate mood',
            pins: [
              {
                id: '1',
                imageUrl: 'https://i.pinimg.com/236x/1.jpg',
                link: 'https://www.pinterest.com/pin/1/',
              },
            ],
          },
        },
      }),
    });

    const view = render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
        onUserUpdated={onUserUpdated}
      />
    );

    const spotlight = screen.getByRole('button', { name: /Add a Pinterest board/ });
    const match = screen.getByRole('heading', { name: 'Match preferences' });
    expect(
      spotlight.compareDocumentPosition(match) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    fireEvent.click(spotlight);
    fireEvent.change(screen.getByRole('textbox', { name: 'Board link' }), {
      target: { value: 'https://www.pinterest.com/padpal/mood-board/' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save board' }));

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    expect(apiFetchMock).toHaveBeenCalledWith('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        pinterestBoardUrl: 'https://www.pinterest.com/padpal/mood-board/',
      }),
    });
    await waitFor(() =>
      expect(onUserUpdated).toHaveBeenCalledWith(
        expect.objectContaining({
          pinterestBoard: expect.objectContaining({ name: 'Roommate mood' }),
        })
      )
    );

    view.unmount();
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{
          email: 'heyabw@gmail.com',
          pinterestBoard: {
            url: 'https://www.pinterest.com/padpal/mood-board/',
            name: 'Roommate mood',
            pins: [
              {
                id: '1',
                imageUrl: 'https://i.pinimg.com/236x/1.jpg',
                link: 'https://www.pinterest.com/pin/1/',
              },
            ],
          },
        }}
      />
    );

    expect(screen.queryByRole('button', { name: /Add a Pinterest board/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Pinterest board/ })).toHaveTextContent(
      'Roommate mood · 1 pin'
    );
  });
});
