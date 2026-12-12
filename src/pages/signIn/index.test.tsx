import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SignIn from './index';

const mockNavigate = jest.fn();
const mockRefreshUser = jest.fn().mockResolvedValue(undefined);
const mockApiFetch = jest.fn();
const mockSendPhoneCode = jest.fn().mockResolvedValue({ mock: true });

jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    isAuthenticated: false,
    refreshUser: mockRefreshUser,
    clearUser: jest.fn(),
  }),
}));

jest.mock('../../api/client', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

jest.mock('../onboarding/submit', () => ({
  sendPhoneCode: (...args: unknown[]) => mockSendPhoneCode(...args),
}));

describe('SignIn landing (KAN-10 / KAN-150)', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockRefreshUser.mockClear();
    mockApiFetch.mockReset();
    mockSendPhoneCode.mockClear();
    sessionStorage.clear();
  });

  test('renders landing hero matching mockup copy and CTAs', () => {
    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /find people worth coming home to/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign up$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^log in$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /terms and conditions/i })).toHaveAttribute(
      'href',
      '/terms'
    );
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/terms'
    );
  });

  test('Sign Up opens registration form, sends OTP, then opens survey', async () => {
    mockApiFetch.mockResolvedValue({
      json: async () => ({ id: 'new-user' }),
    });

    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /^sign up$/i }));

    expect(screen.getByRole('heading', { name: /sign up/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ada' } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '6619772543' } });
    expect(screen.queryByLabelText(/^email$/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret1' } });
    fireEvent.click(screen.getByRole('button', { name: /^sign up$/i }));

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/auth/register',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            password: 'secret1',
            phone: '6619772543',
            name: 'Ada',
          }),
        })
      );
    });
    await waitFor(() => {
      expect(mockSendPhoneCode).toHaveBeenCalledWith('6619772543');
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/survey', { replace: true });
    });
    expect(sessionStorage.getItem('padpal.signupOtpHandoff')).toContain('6619772543');
    expect(mockSendPhoneCode).toHaveBeenCalledTimes(1);
    expect(mockSendPhoneCode.mock.invocationCallOrder[0]).toBeLessThan(
      mockRefreshUser.mock.invocationCallOrder[0]
    );
  });

  test('Log In phone segment submits phone via apiFetch', async () => {
    mockApiFetch.mockResolvedValue({
      json: async () => ({ id: 'u-1', gender: 'Woman' }),
    });

    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^phone$/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    fireEvent.change(screen.getByLabelText(/^phone number$/i), {
      target: { value: '6619772543' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret1' } });
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/auth/login',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ login: '6619772543', password: 'secret1' }),
        })
      );
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/feed', { replace: true });
    });
  });

  test('Log In username segment submits username via apiFetch', async () => {
    mockApiFetch.mockResolvedValue({
      json: async () => ({ id: 'u-2', gender: 'Woman' }),
    });

    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));
    fireEvent.click(screen.getByRole('tab', { name: /^username$/i }));

    fireEvent.change(screen.getByLabelText(/^username$/i), {
      target: { value: 'coolroomie' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret1' } });
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/auth/login',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ login: 'coolroomie', password: 'secret1' }),
        })
      );
    });
  });

  describe('Sign in with Apple and Google (KAN-182)', () => {
    beforeAll(() => {
      if (!globalThis.crypto?.getRandomValues) {
        Object.defineProperty(globalThis, 'crypto', {
          value: jest.requireActual('crypto').webcrypto,
          configurable: true,
        });
      }
    });

    const jsonResponse = (body: unknown, ok = true) => ({
      ok,
      json: () => Promise.resolve(body),
    });

    test('shows configured providers above Sign Up, Apple first', async () => {
      mockApiFetch.mockImplementation((path: string) =>
        Promise.resolve(
          path === '/auth/sso/config'
            ? jsonResponse({ apple: { clientId: 'web.apple' }, google: { clientId: 'g.web' } })
            : jsonResponse({})
        )
      );
      render(
        <MemoryRouter>
          <SignIn />
        </MemoryRouter>
      );

      const apple = await screen.findByRole('button', { name: /continue with apple/i });
      const google = screen.getByRole('button', { name: /continue with google/i });
      const signUp = screen.getByRole('button', { name: /^sign up$/i });
      const buttons = screen.getAllByRole('button');
      expect(buttons.indexOf(apple)).toBeLessThan(buttons.indexOf(google));
      expect(buttons.indexOf(google)).toBeLessThan(buttons.indexOf(signUp));
    });

    test('hides SSO buttons when no provider is configured', async () => {
      mockApiFetch.mockResolvedValue(jsonResponse({ apple: null, google: null }));
      render(
        <MemoryRouter>
          <SignIn />
        </MemoryRouter>
      );
      await waitFor(() => expect(mockApiFetch).toHaveBeenCalledWith('/auth/sso/config'));
      expect(screen.queryByRole('button', { name: /continue with/i })).not.toBeInTheDocument();
    });

    test('Google popup token signs in and opens onboarding for a new account', async () => {
      mockApiFetch.mockImplementation((path: string) =>
        Promise.resolve(
          path === '/auth/sso/config'
            ? jsonResponse({ apple: null, google: { clientId: 'g.web' } })
            : jsonResponse({ id: 'u1', created: true })
        )
      );
      const popup = { closed: false };
      const openSpy = jest.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
      render(
        <MemoryRouter>
          <SignIn />
        </MemoryRouter>
      );

      fireEvent.click(await screen.findByRole('button', { name: /continue with google/i }));
      const authorizeUrl = new URL(String(openSpy.mock.calls[0][0]));
      expect(authorizeUrl.searchParams.get('client_id')).toBe('g.web');
      expect(authorizeUrl.searchParams.get('response_type')).toBe('id_token');

      const state = authorizeUrl.searchParams.get('state');
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: window.location.origin,
          data: { type: 'padpal:sso-callback', hash: `#id_token=tok&state=${state}` },
        })
      );

      await waitFor(() => {
        expect(mockApiFetch).toHaveBeenCalledWith(
          '/auth/sso',
          expect.objectContaining({ method: 'POST' })
        );
        expect(mockNavigate).toHaveBeenCalledWith('/survey', { replace: true });
      });
      const body = JSON.parse(
        mockApiFetch.mock.calls.find(([path]) => path === '/auth/sso')[1].body
      );
      expect(body).toMatchObject({
        provider: 'google',
        idToken: 'tok',
        nonce: authorizeUrl.searchParams.get('nonce'),
      });
      openSpy.mockRestore();
    });
  });
});
