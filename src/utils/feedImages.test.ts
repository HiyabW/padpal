import { normalizeFeedImages, resolveFeedImageUrl } from './feedImages';

describe('feedImages', () => {
  it('passes through absolute and root-relative urls', () => {
    expect(resolveFeedImageUrl('https://cdn.example.com/a.jpg')).toBe(
      'https://cdn.example.com/a.jpg'
    );
    expect(resolveFeedImageUrl('/sign-in/bubbles/card-0.jpeg')).toBe(
      '/sign-in/bubbles/card-0.jpeg'
    );
  });

  it('prefixes API-relative paths with the API base', () => {
    expect(resolveFeedImageUrl('uploads/pic.jpg')).toMatch(/\/uploads\/pic\.jpg$/);
  });

  it('normalizes string arrays and { image } arrays', () => {
    expect(normalizeFeedImages(['https://cdn.example.com/a.jpg'])).toEqual([
      { image: 'https://cdn.example.com/a.jpg' },
    ]);
    expect(
      normalizeFeedImages([{ image: 'https://cdn.example.com/b.jpg' }])
    ).toEqual([{ image: 'https://cdn.example.com/b.jpg' }]);
  });

  it('reads a per-email map from getUser/feed payloads', () => {
    expect(
      normalizeFeedImages(
        { 'a@b.com': [{ image: 'https://cdn.example.com/c.jpg' }] },
        'a@b.com'
      )
    ).toEqual([{ image: 'https://cdn.example.com/c.jpg' }]);
  });
});
