import React from 'react';
import { render, screen } from '@testing-library/react';
import UserCardContent from './UserCardContent';
import type { FeedUser } from '../../../../types/feed';

const baseUser: FeedUser = {
  email: 'jordan@padpal.local',
  name: 'Jordan',
  age: '24',
};

describe('verified badge on the user card', () => {
  test('hides the icon until the person is verified', () => {
    const { rerender } = render(
      <UserCardContent user={baseUser} images={[]} feedOrViewProfile="view profile" />
    );
    expect(screen.getByRole('heading', { name: 'Jordan, 24' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Verified' })).not.toBeInTheDocument();

    rerender(
      <UserCardContent
        user={{ ...baseUser, isVerified: true }}
        images={[]}
        feedOrViewProfile="view profile"
      />
    );
    expect(screen.getByRole('img', { name: 'Verified' })).toBeInTheDocument();
  });
});

describe('zodiac badge on the user card', () => {
  test('shows Virgo as the first About Me badge for a September 4 birthday', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          age: '2001-09-04',
          gender: 'Woman',
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );
    const tags = document.querySelectorAll('.pp-user-card__tag');
    expect(tags[0]).toHaveTextContent(/♍️\s*Virgo/);
    expect(tags[1]).toHaveTextContent(/Woman/);
    expect(document.querySelector('.pp-user-card__badges')?.textContent ?? '').not.toContain(
      'Virgo'
    );
  });

  test('hides the zodiac badge when age is only a number', () => {
    render(
      <UserCardContent
        user={{ ...baseUser, gender: 'Woman' }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );
    const tags = Array.from(document.querySelectorAll('.pp-user-card__tag')).map(
      (el) => el.textContent
    );
    expect(tags.some((t) => t?.includes('Virgo'))).toBe(false);
    expect(tags[0]).toMatch(/Woman/);
  });
});

describe('Instagram feed snapshot on the user card', () => {
  test('renders a snapshot strip at the bottom when present', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          socialConnections: {
            instagram: {
              handle: 'padpal.ig',
              profileUrl: 'https://instagram.com/padpal.ig',
              feedSnapshot: [
                {
                  id: '1',
                  permalink: 'https://www.instagram.com/p/AAA/',
                  thumbnailUrl: 'https://cdn.test/1.jpg',
                },
                {
                  id: '2',
                  permalink: 'https://www.instagram.com/p/BBB/',
                  thumbnailUrl: 'https://cdn.test/2.jpg',
                },
              ],
            },
          },
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    expect(screen.getByLabelText('Instagram snapshot')).toBeInTheDocument();
    expect(screen.getByText('@padpal.ig')).toBeInTheDocument();
    expect(document.querySelectorAll('.pp-user-card__ig-feed-item')).toHaveLength(2);
  });
});

describe('Pinterest board on the user card', () => {
  test('renders the latest pins at the bottom of the card', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          pinterestBoard: {
            url: 'https://www.pinterest.com/jordan/mood-board/',
            name: 'Roommate mood',
            pins: [
              {
                id: '1',
                imageUrl: 'https://i.pinimg.com/236x/1.jpg',
                link: 'https://www.pinterest.com/pin/1/',
                description: 'A lamp',
              },
              {
                id: '2',
                imageUrl: 'https://i.pinimg.com/236x/2.jpg',
                link: 'https://www.pinterest.com/pin/2/',
              },
              {
                id: '3',
                imageUrl: 'https://evil.example/3.jpg',
                link: 'https://www.pinterest.com/pin/3/',
              },
            ],
          },
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    const board = screen.getByLabelText('Pinterest board');
    expect(board).toHaveTextContent('Roommate mood');
    expect(
      screen.getByRole('link', { name: 'Roommate mood on Pinterest' })
    ).toHaveAttribute('href', 'https://www.pinterest.com/jordan/mood-board/');
    expect(screen.getByRole('link', { name: 'A lamp' })).toHaveAttribute(
      'href',
      'https://www.pinterest.com/pin/1/'
    );
    expect(document.querySelectorAll('.pp-user-card__pin')).toHaveLength(2);
    expect(board.compareDocumentPosition(screen.getByRole('heading', { name: 'About Me' })) &
      Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });
});

describe('move-in date on the user card', () => {
  test('shows abbreviated move-in beside budget', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          budget: [{ min: 1000, max: 2200 }],
          expectedMoveOut: '2027-01-12T00:00:00.000Z',
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    expect(screen.getByLabelText('Budget 2200')).toBeInTheDocument();
    expect(screen.getByLabelText('Move-in Jan 12')).toHaveTextContent('🗓️');
    expect(screen.getByLabelText('Move-in Jan 12')).toHaveTextContent('Jan 12');
  });
});

describe('move-to city on the user card', () => {
  test('shows city under budget and move-in', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          budget: [{ min: 1000, max: 2200 }],
          expectedMoveOut: '2027-01-12T00:00:00.000Z',
          city: ['Los Angeles', 'New York'],
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    const city = screen.getByLabelText('Looking in Los Angeles');
    expect(city).toHaveTextContent('📍');
    expect(city).toHaveTextContent('Los Angeles');
    expect(screen.queryByText('New York')).not.toBeInTheDocument();
  });

  test('shows the picked neighborhood instead of its city', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          budget: [{ min: 1000, max: 2200 }],
          city: ['Los Angeles'],
          neighborhood: 'Santa Monica',
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    const place = screen.getByLabelText('Looking in Santa Monica');
    expect(place).toHaveTextContent('Santa Monica');
    expect(screen.queryByText('Los Angeles')).not.toBeInTheDocument();
  });

  test('hides city when preference is empty', () => {
    render(
      <UserCardContent
        user={{
          ...baseUser,
          budget: [{ min: 1000, max: 2200 }],
          city: [],
        }}
        images={[]}
        feedOrViewProfile="feed"
      />
    );

    expect(screen.queryByLabelText(/Looking in/)).not.toBeInTheDocument();
  });
});

describe('hero social links', () => {
  test('stack below the share button, next to the name, in Instagram, X, TikTok order', () => {
    render(
      <UserCardContent
        user={{ ...baseUser, name: 'Woldegebriel', instagram: 'wg', twitter: 'wg', tiktok: 'wg' }}
        images={[]}
      />
    );

    const heading = screen.getByRole('heading', { name: 'Woldegebriel, 24' });
    const links = ['Instagram', 'X', 'TikTok'].map((label) =>
      screen.getByRole('link', { name: label })
    );
    const share = screen.getByRole('button', { name: 'Share Woldegebriel' });

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'https://instagram.com/wg',
      'https://x.com/wg',
      'https://www.tiktok.com/@wg',
    ]);
    links.forEach((link) => {
      expect(share.contains(link)).toBe(false);
      expect(
        heading.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });
  });

  test('renders no social column when the user has no links', () => {
    const { container } = render(<UserCardContent user={baseUser} images={[]} />);

    expect(screen.queryByRole('link', { name: /Instagram|^X$|TikTok/ })).not.toBeInTheDocument();
    expect(container.querySelector('.pp-user-card__socials')).toBeNull();
  });
});
