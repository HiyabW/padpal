import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SignIn from './index';

const mockNavigate = jest.fn();
const mockRefreshUser = jest.fn().mockResolvedValue(undefined);
const mockApiFetch = jest.fn();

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

describe('SignIn landing (KAN-10)', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockRefreshUser.mockClear();
    mockApiFetch.mockReset();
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

  test('Sign Up opens registration form and submits via apiFetch', async () => {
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
      expect(mockNavigate).toHaveBeenCalledWith('/survey', { replace: true });
    });
  });

  test('Log In opens login form and submits username or phone via apiFetch', async () => {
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
    expect(screen.queryByLabelText(/^email$/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/username or phone/i), {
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
});
