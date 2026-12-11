import { compressImageFile } from './compressImage';

describe('compressImageFile', () => {
  test('returns the original file when createImageBitmap is unavailable', async () => {
    const original = global.createImageBitmap;
    // @ts-expect-error — force fallback path in jsdom
    delete global.createImageBitmap;

    const file = new File(['abc'], 'pic.png', { type: 'image/png' });
    await expect(compressImageFile(file)).resolves.toBe(file);

    global.createImageBitmap = original;
  });
});
