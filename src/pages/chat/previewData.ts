/**
 * @fileoverview Fixture chats for `/chat?preview=1` visual QA.
 */

import type { ChatsResponse } from '../../types/chat';

/** Dev-only fixture for `/chat?preview=1` visual QA against KAN-8 mockup. */
export const PREVIEW_CHATS: ChatsResponse = {
  messages: {
    sydney: {
      id: 'sydney',
      name: 'Sydney',
      pfp: '/sign-in/bubbles/card-0.jpeg',
      sortedMessages: [
        {
          _id: 'm1',
          from: 'sydney',
          to: 'me',
          message: "No I'm from Glendale but I went to g..",
          date: '2026-12-09T20:00:00.000Z',
        },
      ],
      hasMore: false,
      hasUnread: true,
      unreadCount: 1,
    },
    aliyah: {
      id: 'aliyah',
      name: 'Aliyah',
      pfp: '/sign-in/bubbles/card-1.jpeg',
      sortedMessages: [
        {
          _id: 'm2',
          from: 'aliyah',
          to: 'me',
          message: "No I'm from Glendale but I went to g..",
          date: '2026-12-09T19:30:00.000Z',
        },
      ],
      hasMore: false,
    },
    kenzie: {
      id: 'kenzie',
      name: 'Kenzie',
      pfp: '/sign-in/bubbles/card-2.jpeg',
      sortedMessages: [
        {
          _id: 'm3',
          from: 'kenzie',
          to: 'me',
          message: "No I'm from Glendale but I went to g..",
          date: '2026-12-09T19:00:00.000Z',
        },
      ],
      hasMore: false,
    },
    olivia: {
      id: 'olivia',
      name: 'Olivia',
      pfp: '/sign-in/bubbles/bubblePic1.jpg',
      sortedMessages: [
        {
          _id: 'm4',
          from: 'olivia',
          to: 'me',
          message: "No I'm from Glendale but I went to g..",
          date: '2026-12-09T18:30:00.000Z',
        },
      ],
      hasMore: false,
    },
    robin: {
      id: 'robin',
      name: 'Robin',
      pfp: '/sign-in/bubbles/bubblePic2.jpg',
      sortedMessages: [
        {
          _id: 'm5',
          from: 'robin',
          to: 'me',
          message: "No I'm from Glendale but I went to g..",
          date: '2026-12-09T18:00:00.000Z',
        },
      ],
      hasMore: false,
    },
    /** Unmessaged match — strip only, not inbox. */
    jordan: {
      id: 'jordan',
      name: 'Jordan',
      pfp: '/sign-in/bubbles/card-0.jpeg',
      sortedMessages: [],
      hasMore: false,
    },
  },
};
