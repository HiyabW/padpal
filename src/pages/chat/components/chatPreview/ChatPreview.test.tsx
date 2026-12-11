import { render, screen } from '@testing-library/react';
import ChatPreview from './index';
import type { ChatThread } from '../../../../types/chat';

const thread: ChatThread = {
  id: 'alice',
  name: 'Alice',
  pfp: 'https://cdn.example/alice.jpg',
  sortedMessages: [
    {
      message: 'hey there',
      date: '2024-06-09T12:00:00.000Z',
    },
  ],
};

describe('ChatPreview unread column', () => {
  test('reserves a left unread column even when the thread is read', () => {
    const { container } = render(
      <ChatPreview
        userId="alice"
        user={thread}
        justSent={null}
        unread={false}
        onOpen={jest.fn()}
      />
    );

    expect(container.querySelector('.ChatPreview__unread')).toBeInTheDocument();
    expect(container.querySelector('.ChatPreview__unreadDot')).not.toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  test('shows the unread dot inside the left column when unread', () => {
    const { container } = render(
      <ChatPreview
        userId="alice"
        user={{ ...thread, hasUnread: true }}
        justSent={null}
        unread
        onOpen={jest.fn()}
      />
    );

    const column = container.querySelector('.ChatPreview__unread');
    const dot = container.querySelector('.ChatPreview__unreadDot');
    expect(column).toContainElement(dot as HTMLElement);
    expect(screen.getByLabelText(/alice, unread/i)).toBeInTheDocument();
  });
});
