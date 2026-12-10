import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';

jest.mock('./api/client', () => ({
  apiFetch: jest.fn(async () =>
    Promise.resolve({
      ok: true,
      json: async () => ({ user: null }),
    })
  ),
  ApiError: class ApiError extends Error {},
  baseURL: 'http://localhost:3007',
  default: jest.fn(),
}));

jest.mock('./pages/signIn', () => () => <div>Sign In Page</div>);
jest.mock('./pages/survey', () => () => <div>Survey Page</div>);
jest.mock('./pages/feed', () => () => <div>Feed Page</div>);
jest.mock('./pages/chat', () => () => <div>Chat Page</div>);
jest.mock('./pages/viewProfile', () => () => <div>View Profile Page</div>);
jest.mock('./pages/editProfile', () => () => <div>Edit Profile Page</div>);
jest.mock('./pages/rooms', () => () => <div>Rooms Page</div>);

test('renders the sign-in route as the app smoke shell', async () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

  await waitFor(() => {
    expect(screen.getByText('Sign In Page')).toBeInTheDocument();
  });
});
