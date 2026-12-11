import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BottomNavBar from './BottomNavBar';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u-1' },
    loading: false,
    isAuthenticated: true,
    refreshUser: jest.fn(),
    clearUser: jest.fn(),
  }),
}));

describe('BottomNavBar', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  test('renders authenticated tab targets', () => {
    render(
      <MemoryRouter initialEntries={['/feed']}>
        <BottomNavBar />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /home/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /rooms/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /chat/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /profile/i })).toBeInTheDocument();
  });

  test('exposes unread chat badge in the accessible name', () => {
    render(
      <MemoryRouter initialEntries={['/feed']}>
        <BottomNavBar showChatBadge />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('button', { name: /chat, unread messages/i })
    ).toBeInTheDocument();
  });

  test('navigates to chat and profile routes', () => {
    render(
      <MemoryRouter initialEntries={['/feed']}>
        <BottomNavBar />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /chat/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/chat');

    fireEvent.click(screen.getByRole('button', { name: /profile/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/viewProfile?id=u-1');
  });
});
