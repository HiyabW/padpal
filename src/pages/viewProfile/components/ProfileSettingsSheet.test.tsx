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

jest.mock('../../../utils/uploadImage', () => ({
  uploadProfileImage: jest.fn(),
}));

const uploadProfileImage = jest.requireMock('../../../utils/uploadImage')
  .uploadProfileImage as jest.Mock;

function asFileList(files: File[]): FileList {
  const list = {
    length: files.length,
    item: (index: number) => files[index] ?? null,
    [Symbol.iterator]: function* iterator() {
      for (const file of files) yield file;
    },
  } as FileList;
  files.forEach((file, index) => {
    Object.defineProperty(list, index, {
      value: file,
      enumerable: true,
    });
  });
  return list;
};

const apiFetchMock = apiFetch as jest.Mock;

describe('profile match preferences', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
    uploadProfileImage.mockReset();
    uploadProfileImage.mockImplementation(async (file: File) => {
      return `https://cdn.example/${file.name}`;
    });
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) =>
        window.setTimeout(() => cb(Date.now()), 0) as unknown as number
      );
  });

  afterEach(() => {
    jest.restoreAllMocks();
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
    await waitFor(() =>
      expect(document.querySelector('.is-menu-entered')).toBeTruthy()
    );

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
    expect(document.querySelector('.pp-profile-settings__backdrop')).toBeNull();
  });

  test('pushes every option page over the same full-size settings surface', async () => {
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com', isVerified: true }}
      />
    );

    expect(document.querySelector('.pp-profile-settings__backdrop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Change email/i }));

    await waitFor(() =>
      expect(document.querySelector('.pp-profile-settings.is-pushed')).toBeTruthy()
    );
    expect(screen.getByRole('heading', { name: 'Change email' })).toBeTruthy();
    expect(document.querySelector('.pp-profile-settings__pane--option')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Back'));
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Settings and activity' })
      ).toBeTruthy()
    );
    expect(document.querySelector('.pp-profile-settings.is-pushed')).toBeNull();
  });

  test('socials panel requires identity verification before handles', () => {
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="socials"
        onClose={() => undefined}
        user={{
          email: 'heyabw@gmail.com',
          isVerified: false,
          socialConnections: { instagram: null, twitter: null, tiktok: null },
        }}
      />
    );

    expect(screen.getByText(/Verify your identity first/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save Instagram' })).toBeNull();
  });

  test('Social links row is disabled until identity is verified', () => {
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        onClose={() => undefined}
        user={{
          email: 'heyabw@gmail.com',
          isVerified: false,
          socialConnections: { instagram: null, twitter: null, tiktok: null },
        }}
      />
    );

    const row = screen.getByRole('button', { name: /Social links/i });
    expect(row).toBeDisabled();
    expect(screen.getByText(/Verify identity to unlock/i)).toBeTruthy();
  });

  test('verified users can save Instagram, X, and TikTok handles', async () => {
    apiFetchMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (String(path).includes('/handle/available')) {
        return { ok: true, json: async () => ({ available: true }) };
      }
      if (String(path).includes('/auth/social/instagram/handle') && init?.method === 'PUT') {
        return {
          ok: true,
          json: async () => ({
            user: {
              instagram: 'https://instagram.com/padpal.ig',
              socialConnections: {
                instagram: {
                  handle: 'padpal.ig',
                  profileUrl: 'https://instagram.com/padpal.ig',
                  method: 'handle',
                },
                twitter: null,
                tiktok: null,
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const onUserUpdated = jest.fn();
    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="socials"
        onClose={() => undefined}
        onUserUpdated={onUserUpdated}
        user={{
          email: 'heyabw@gmail.com',
          isVerified: true,
          socialConnections: { instagram: null, twitter: null, tiktok: null },
        }}
      />
    );

    expect(screen.getByText(/Add your Instagram, X, and TikTok handles/i)).toBeTruthy();
    expect(screen.getByLabelText('TikTok handle')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Instagram handle'), {
      target: { value: 'padpal.ig' },
    });

    await waitFor(() => expect(screen.getByText(/Ready to save/i)).toBeTruthy(), {
      timeout: 3000,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Instagram' }));

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith('/auth/social/instagram/handle', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle: 'padpal.ig' }),
      })
    );
    await waitFor(() =>
      expect(onUserUpdated).toHaveBeenCalledWith(
        expect.objectContaining({
          instagram: 'https://instagram.com/padpal.ig',
        })
      )
    );
    expect(screen.getByRole('heading', { name: 'Social links' })).toBeTruthy();
  });

  test('marks nonexistent handles as not found and keeps Save disabled', async () => {
    apiFetchMock.mockImplementation(async (path: string) => {
      if (String(path).includes('/handle/available')) {
        return {
          ok: false,
          status: 404,
          json: async () => ({
            error: { message: 'Could not find that Instagram account.' },
          }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="socials"
        onClose={() => undefined}
        user={{
          email: 'heyabw@gmail.com',
          isVerified: true,
          socialConnections: { instagram: null, twitter: null, tiktok: null },
        }}
      />
    );

    fireEvent.change(screen.getByLabelText('Instagram handle'), {
      target: { value: 'bebfnowkfnekdnenwkcn' },
    });

    await waitFor(
      () => expect(screen.getByText(/Could not find that account/i)).toBeTruthy(),
      { timeout: 3000 }
    );
    expect(screen.getByRole('button', { name: 'Save Instagram' })).toBeDisabled();
  });

  test('disconnect clears a verified Instagram connection', async () => {
    const onUserUpdated = jest.fn();
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          instagram: '',
          socialConnections: { instagram: null, twitter: null, tiktok: null },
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
          isVerified: true,
          instagram: 'https://instagram.com/padpal.ig',
          socialConnections: {
            instagram: {
              handle: 'padpal.ig',
              profileUrl: 'https://instagram.com/padpal.ig',
              verifiedAt: '2026-12-11T00:00:00.000Z',
            },
            twitter: null,
            tiktok: null,
          },
        }}
      />
    );

    expect(screen.getByText(/Linked @padpal.ig/i)).toBeTruthy();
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

    expect(document.querySelector('.pp-profile-settings__results--in')).toBeTruthy();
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

  test('stays put when the profile re-renders while the sheet is open', async () => {
    const view = render(
      <ProfileSettingsSheet
        open
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
      />
    );

    await waitFor(() =>
      expect(document.querySelector('.pp-profile-settings.is-menu-entered')).toBeTruthy()
    );

    view.rerender(
      <ProfileSettingsSheet
        open
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com', theme: 'light' }}
      />
    );

    expect(document.querySelector('.pp-profile-settings.is-menu-entered')).toBeTruthy();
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

  test('uploads multiple selected photos up to three', async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ images: [] }),
    });

    const { container } = render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="photos"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
        images={[]}
      />
    );

    await waitFor(() =>
      expect(screen.getByText(/No photos yet/i)).toBeTruthy()
    );

    const input = container.querySelector(
      'input.pp-profile-settings__photo-file-input'
    ) as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.multiple).toBe(true);

    fireEvent.change(input, {
      target: {
        files: asFileList([
          new File(['a'], 'a.jpg', { type: 'image/jpeg' }),
          new File(['b'], 'b.jpg', { type: 'image/jpeg' }),
          new File(['c'], 'c.jpg', { type: 'image/jpeg' }),
          new File(['d'], 'd.jpg', { type: 'image/jpeg' }),
        ]),
      },
    });

    await waitFor(() => {
      expect(uploadProfileImage).toHaveBeenCalledTimes(3);
    });
    await waitFor(() => {
      expect(screen.getByAltText('Profile photo 1')).toBeTruthy();
      expect(screen.getByAltText('Profile photo 2')).toBeTruthy();
      expect(screen.getByAltText('Profile photo 3')).toBeTruthy();
    });
    expect(screen.getByText(/Limit 3 photos/i)).toBeTruthy();
  });

  test('add control labels remaining multi-select capacity', async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        images: [{ image: 'https://cdn.example/existing.jpg', order: 0 }],
      }),
    });

    render(
      <ProfileSettingsSheet
        open
        entrance="immediate"
        initialPanel="photos"
        onClose={() => undefined}
        user={{ email: 'heyabw@gmail.com' }}
        images={[
          { image: 'https://cdn.example/existing.jpg', order: 0 },
        ]}
      />
    );

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Add photos/i })).toBeTruthy()
    );
  });

});
