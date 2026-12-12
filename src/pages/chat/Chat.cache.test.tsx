import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Chat from './index';
import { queryKeys } from '../../api/queryClient';
import { createTestQueryClient, QueryWrapper } from '../../testUtils/queryWrapper';

jest.mock('../../api/client', () => ({ apiFetch: jest.fn(() => new Promise(() => {})) }));
jest.mock('../../api/socket', () => ({
  setChatSocketHandlers: jest.fn(),
  clearChatSocketHandlers: jest.fn(),
}));
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'me' }, loading: false, isAuthenticated: true }),
}));

describe('Chat from cache (KAN-168)', () => {
  test('shows cached threads at once instead of the skeleton', () => {
    const client = createTestQueryClient();
    client.setQueryData(queryKeys.chats('me'), {
      messages: {
        'peer-1': {
          id: 'peer-1',
          name: 'Jordan',
          sortedMessages: [{ _id: 'm1', from: 'peer-1', to: 'me', message: 'hey there', date: new Date().toISOString() }],
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/chat']}>
        <QueryWrapper client={client}>
          <Chat />
        </QueryWrapper>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Matches' })).toBeInTheDocument();
    expect(screen.getAllByText('Jordan').length).toBeGreaterThan(0);
  });
});
