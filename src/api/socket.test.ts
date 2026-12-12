import { resolveSocketURL } from './socket';

jest.mock('./client', () => ({
  apiFetch: jest.fn(),
  baseURL: 'http://localhost:3007',
}));

describe('resolveSocketURL', () => {
  it('skips sockets for the Vercel API, absolute or proxied', () => {
    expect(resolveSocketURL('https://padpal-api.vercel.app', '')).toBeNull();
    expect(resolveSocketURL('/api', '')).toBeNull();
  });

  it('uses the API host when it can hold sockets', () => {
    expect(resolveSocketURL('http://localhost:3007', '')).toBe('http://localhost:3007');
  });

  it('honours an explicit socket host or opt-out', () => {
    expect(resolveSocketURL('/api', 'https://rt.example.com')).toBe('https://rt.example.com');
    expect(resolveSocketURL('http://localhost:3007', 'off')).toBeNull();
  });
});
