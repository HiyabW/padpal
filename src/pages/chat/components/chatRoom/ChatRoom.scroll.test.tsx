import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ChatRoom from './index';
import { apiFetch } from '../../../../api/client';
import type { ChatThread } from '../../../../types/chat';

jest.mock('../../../../api/client', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('../../../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'me' } }),
}));

jest.mock('./components/settings', () => () => null);

const apiFetchMock = apiFetch as jest.Mock;

function thread(messages: ChatThread['sortedMessages'], hasMore = false): ChatThread {
  return {
    id: 'alex',
    name: 'Alex',
    pfp: '/alex.jpg',
    hasMore,
    sortedMessages: messages,
  };
}

const history = [
  {
    _id: 'm-new',
    from: 'alex',
    to: 'me',
    message: 'latest',
    date: '2026-12-11T18:00:00.000Z',
  },
  {
    _id: 'm-old',
    from: 'me',
    to: 'alex',
    message: 'earlier',
    date: '2026-12-11T12:00:00.000Z',
  },
];

describe('ChatRoom new-message scroll', () => {
  let scrollHeight = 800;
  const scrollTo = jest.fn();

  beforeEach(() => {
    scrollHeight = 800;
    scrollTo.mockReset();
    apiFetchMock.mockReset();
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get() {
        return scrollHeight;
      },
    });
    HTMLElement.prototype.scrollTo = scrollTo;
  });

  function renderRoom(
    messages = history,
    extra: Partial<React.ComponentProps<typeof ChatRoom>> = {}
  ) {
    const props = {
      user: thread(messages),
      justSent: null as string | null,
      setJustSent: jest.fn(),
      onBack: jest.fn(),
      active: true,
      ...extra,
    };
    const view = render(<ChatRoom {...props} />);
    return { ...view, props };
  }

  test('opens a room at the bottom without a slide', () => {
    const { container } = renderRoom();
    const scroller = container.querySelector(
      '.ChatRoomDiv__messages'
    ) as HTMLElement;

    expect(scroller.scrollTop).toBe(800);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(container.querySelector('.is-arriving')).not.toBeInTheDocument();
  });

  test('slides to the bottom when you send a message', () => {
    const setJustSent = jest.fn();
    apiFetchMock.mockReturnValue(new Promise(() => {}));
    const { container, rerender, props } = renderRoom(history, { setJustSent });

    scrollTo.mockClear();
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'on my way' },
    });
    fireEvent.click(screen.getByLabelText('Send'));

    expect(setJustSent).toHaveBeenCalledWith('on my way');

    rerender(
      <ChatRoom {...props} setJustSent={setJustSent} justSent="on my way" />
    );

    expect(scrollTo).toHaveBeenCalledWith({ top: 800, behavior: 'smooth' });
    const pending = screen.getByText('on my way').closest('.ChatRoomDiv__message');
    expect(pending).toHaveClass('is-arriving');
    expect(pending).toHaveClass('outgoing');
    expect(container.querySelector('.is-pending')).toBe(pending);
  });

  test('slides an incoming message up into view', () => {
    const { rerender, props } = renderRoom();
    scrollTo.mockClear();

    const incoming = {
      _id: 'm-reply',
      from: 'alex',
      to: 'me',
      message: 'see you there',
      date: '2026-12-11T18:05:00.000Z',
    };

    rerender(
      <ChatRoom
        {...props}
        user={thread([incoming, ...history])}
      />
    );

    expect(scrollTo).toHaveBeenCalledWith({ top: 800, behavior: 'smooth' });
    const bubble = screen.getByText('see you there').closest('.ChatRoomDiv__message');
    expect(bubble).toHaveClass('is-arriving');
    expect(bubble).toHaveClass('incoming');
  });

  test('keeps your place when older messages load above', async () => {
    let resolveOlder: (value: unknown) => void = () => {};
    apiFetchMock.mockReturnValue(
      new Promise((resolve) => {
        resolveOlder = resolve;
      })
    );
    const onOlderMessagesLoaded = jest.fn();
    const { container, rerender, props } = renderRoom(history, {
      onOlderMessagesLoaded,
      user: thread(history, true),
    });

    const scroller = container.querySelector(
      '.ChatRoomDiv__messages'
    ) as HTMLElement;
    scroller.scrollTop = 0;
    scrollTo.mockClear();
    fireEvent.scroll(scroller);

    scrollHeight = 1200;
    await actResolve(resolveOlder, {
      ok: true,
      json: async () => ({
        messages: [
          {
            _id: 'm-older',
            from: 'alex',
            to: 'me',
            message: 'way earlier',
            date: '2026-12-10T12:00:00.000Z',
          },
        ],
        hasMore: false,
      }),
    });

    await waitFor(() => expect(onOlderMessagesLoaded).toHaveBeenCalled());
    const [, older] = onOlderMessagesLoaded.mock.calls[0];

    rerender(
      <ChatRoom
        {...props}
        user={thread([...history, ...older], false)}
        onOlderMessagesLoaded={onOlderMessagesLoaded}
      />
    );

    expect(scrollTo).not.toHaveBeenCalled();
    expect(scroller.scrollTop).toBe(400);
    expect(screen.getByText('way earlier')).toBeInTheDocument();
  });
});

async function actResolve(
  resolve: (value: unknown) => void,
  value: unknown
) {
  const { act } = await import('@testing-library/react');
  await act(async () => {
    resolve(value);
  });
}
