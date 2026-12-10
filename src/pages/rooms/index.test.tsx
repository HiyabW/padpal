import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Rooms from './index';

const mockRefreshUser = jest.fn().mockResolvedValue(undefined);
const mockApiFetch = jest.fn();
let mockUser: { id: string; roomsMode?: string | null } | null = {
  id: 'user-1',
  roomsMode: null,
};
let mockLoading = false;

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    loading: mockLoading,
    isAuthenticated: Boolean(mockUser?.id),
    refreshUser: mockRefreshUser,
    clearUser: jest.fn(),
  }),
}));

jest.mock('../../api/client', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe('Rooms mode entry (KAN-17)', () => {
  beforeEach(() => {
    mockRefreshUser.mockClear();
    mockApiFetch.mockReset();
    mockLoading = false;
    mockUser = { id: 'user-1', roomsMode: null };
  });

  test('first visit shows the entry screen', () => {
    render(<Rooms />);

    expect(
      screen.getByRole('heading', { name: /how do you want to use rooms/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /i have a vacancy/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /i want to fill a vacancy/i })
    ).toBeInTheDocument();
  });

  test('saving vacancy mode posts roomsMode and opens the active feed', async () => {
    mockApiFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ updated: { matchedCount: 1 }, isOnboarded: true }),
    });
    mockRefreshUser.mockImplementation(async () => {
      mockUser = { id: 'user-1', roomsMode: 'vacancy' };
      return mockUser;
    });

    render(<Rooms />);

    fireEvent.click(screen.getByRole('button', { name: /i have a vacancy/i }));
    fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith('/auth/survey', {
        method: 'POST',
        body: JSON.stringify({ roomsMode: 'vacancy' }),
      });
    });

    expect(await screen.findByRole('heading', { name: /your vacancy/i })).toBeInTheDocument();
    expect(mockRefreshUser).toHaveBeenCalled();
  });

  test('return visits with roomsMode skip the entry screen', () => {
    mockUser = { id: 'user-1', roomsMode: 'fill' };

    render(<Rooms />);

    expect(screen.getByRole('heading', { name: /find a room/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /how do you want to use rooms/i })
    ).not.toBeInTheDocument();
  });
});
