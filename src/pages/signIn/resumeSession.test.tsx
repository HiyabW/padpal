import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SignIn from './index';

const mockAuth = { user: null as { id: string } | null, loading: true };
let mockHasSession = false;

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    ...mockAuth,
    isAuthenticated: Boolean(mockAuth.user),
    refreshUser: jest.fn(),
    clearUser: jest.fn(),
  }),
}));

jest.mock('../../api/nativeAuth', () => ({
  hasNativeSession: () => mockHasSession,
}));

jest.mock('../../api/client', () => ({ apiFetch: jest.fn() }));
jest.mock('../onboarding/submit', () => ({ sendPhoneCode: jest.fn() }));
jest.mock('../feed', () => ({ __esModule: true, default: () => null }));

const landingHeading = () =>
  screen.queryByRole('heading', { name: /find people worth coming home to/i });

describe('SignIn on relaunch (KAN-160)', () => {
  test('holds a blank screen while a stored native session is checked', () => {
    mockHasSession = true;
    mockAuth.loading = true;
    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );
    expect(landingHeading()).not.toBeInTheDocument();
  });

  test('shows the landing page right away when there is no stored session', () => {
    mockHasSession = false;
    mockAuth.loading = true;
    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );
    expect(landingHeading()).toBeInTheDocument();
  });

  test('shows the landing page once a stored session turns out invalid', () => {
    mockHasSession = true;
    mockAuth.loading = false;
    mockAuth.user = null;
    render(
      <MemoryRouter>
        <SignIn />
      </MemoryRouter>
    );
    expect(landingHeading()).toBeInTheDocument();
  });
});
