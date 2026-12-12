type FakeImage = { src: string; onload?: () => void; onerror?: () => void };

const created: FakeImage[] = [];

beforeEach(() => {
  created.length = 0;
  jest.resetModules();
  (global as unknown as { Image: unknown }).Image = jest.fn(() => {
    const img: FakeImage = { src: '' };
    created.push(img);
    return img;
  });
});

describe('preloadImage', () => {
  test('resolves true on load and reuses the cached promise', async () => {
    // Arrange
    const { preloadImage } = await import('./preloadImage');

    // Act
    const first = preloadImage('/a.jpg');
    const second = preloadImage('/a.jpg');
    created[0].onload?.();

    // Assert
    await expect(first).resolves.toBe(true);
    expect(second).toBe(first);
    expect(created).toHaveLength(1);
    expect(created[0].src).toBe('/a.jpg');
  });

  test('resolves false on error or a missing URL', async () => {
    const { preloadImage } = await import('./preloadImage');

    const broken = preloadImage('/broken.jpg');
    created[0].onerror?.();

    await expect(broken).resolves.toBe(false);
    await expect(preloadImage(undefined)).resolves.toBe(false);
  });

  test('preloadImages skips empty URLs', async () => {
    const { preloadImages } = await import('./preloadImage');

    const all = preloadImages(['/x.jpg', null, '', '/y.jpg']);
    created.forEach((img) => img.onload?.());

    await expect(all).resolves.toEqual([true, true]);
  });
});
