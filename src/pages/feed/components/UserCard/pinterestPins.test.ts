import { pinterestBoardView } from './pinterestPins';
import type { FeedUser } from '../../../../types/feed';

const user: FeedUser = {
  email: 'jordan@padpal.local',
  pinterestBoard: {
    url: 'https://www.pinterest.com/jordan/mood-board/',
    name: 'Roommate mood',
    pins: [
      {
        id: '1',
        imageUrl: 'https://i.pinimg.com/236x/a.jpg',
        link: 'https://www.pinterest.com/pin/1/',
        description: 'Lamp',
      },
      {
        id: '2',
        imageUrl: 'http://i.pinimg.com/236x/b.jpg',
        link: 'https://www.pinterest.com/pin/2/',
      },
      {
        id: '3',
        imageUrl: 'https://evil.example/b.jpg',
        link: 'https://www.pinterest.com/pin/3/',
      },
      {
        id: '4',
        imageUrl: 'https://i.pinimg.com/236x/c.jpg',
        link: 'https://evil.example/pin/4/',
      },
    ],
  },
};

describe('pinterestBoardView', () => {
  test('keeps https pinimg images that link back to Pinterest', () => {
    const view = pinterestBoardView(user);
    expect(view?.name).toBe('Roommate mood');
    expect(view?.url).toBe('https://www.pinterest.com/jordan/mood-board/');
    expect(view?.pins).toEqual([
      {
        id: '1',
        imageUrl: 'https://i.pinimg.com/236x/a.jpg',
        link: 'https://www.pinterest.com/pin/1/',
        description: 'Lamp',
      },
    ]);
  });

  test('hides a board with no safe pins', () => {
    expect(
      pinterestBoardView({
        email: 'jordan@padpal.local',
        pinterestBoard: {
          url: 'https://www.pinterest.com/jordan/mood-board/',
          name: 'Empty',
          pins: [],
        },
      })
    ).toBeNull();
  });
});
