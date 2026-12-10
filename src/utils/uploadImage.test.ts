import { deleteProfileImage, uploadProfileImage } from './uploadImage';
import { compressImageFile } from './compressImage';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('./compressImage', () => ({
  compressImageFile: jest.fn(async (file: File) => file),
}));

const { apiFetch } = jest.requireMock('../api/client') as {
  apiFetch: jest.Mock;
};

const compressMock = compressImageFile as jest.MockedFunction<
  typeof compressImageFile
>;

describe('uploadProfileImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    compressMock.mockImplementation(async (file: File) => file);
  });

  test('rejects unsupported content types', async () => {
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Please upload a JPEG, PNG, WebP, or iPhone (HEIC) image'
    );
  });

  test('uploads via API multipart and returns imageUrl', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({
        imageUrl: 'https://cdn.example.com/pic.jpg',
        key: 'profiles/u1/pic.jpg',
      }),
    });

    const file = new File(['abc'], 'pic.jpg', { type: 'image/jpeg' });
    await expect(uploadProfileImage(file)).resolves.toBe('https://cdn.example.com/pic.jpg');

    expect(apiFetch).toHaveBeenCalledWith(
      '/images/upload',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    );

    const call = apiFetch.mock.calls[0][1] as { body: FormData };
    expect(call.body.get('file')).toBeTruthy();
  });

  test('converts HEIC via compressImage then uploads JPEG', async () => {
    const jpeg = new File(['jpeg'], 'IMG_0001.jpg', { type: 'image/jpeg' });
    compressMock.mockResolvedValueOnce(jpeg);
    apiFetch.mockResolvedValueOnce({
      json: async () => ({
        imageUrl: 'https://cdn.example.com/heic.jpg',
      }),
    });

    const heic = new File(['heic'], 'IMG_0001.HEIC', { type: 'image/heic' });
    await expect(uploadProfileImage(heic)).resolves.toBe(
      'https://cdn.example.com/heic.jpg'
    );

    expect(compressMock).toHaveBeenCalledWith(
      heic,
      expect.objectContaining({ forceJpeg: true })
    );
  });

  test('accepts HEIC with empty MIME when filename ends in .heic', async () => {
    const jpeg = new File(['jpeg'], 'photo.jpg', { type: 'image/jpeg' });
    compressMock.mockResolvedValueOnce(jpeg);
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ imageUrl: 'https://cdn.example.com/empty-mime.jpg' }),
    });

    const heic = new File(['heic'], 'IMG_2.heic', { type: '' });
    await expect(uploadProfileImage(heic)).resolves.toBe(
      'https://cdn.example.com/empty-mime.jpg'
    );
  });

  test('throws when HEIC cannot be converted to an uploadable type', async () => {
    const heic = new File(['heic'], 'IMG_0001.HEIC', { type: 'image/heic' });
    compressMock.mockResolvedValueOnce(heic);

    await expect(uploadProfileImage(heic)).rejects.toThrow(
      'Could not convert this iPhone photo'
    );
    expect(apiFetch).not.toHaveBeenCalled();
  });

  test('throws when upload response is incomplete', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ key: 'profiles/u1/pic.jpg' }),
    });

    const file = new File(['abc'], 'pic.png', { type: 'image/png' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Upload returned an invalid response'
    );
  });
});

describe('deleteProfileImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('no-ops for empty or data URLs', async () => {
    await deleteProfileImage(undefined);
    await deleteProfileImage('data:image/png;base64,abc');
    expect(apiFetch).not.toHaveBeenCalled();
  });

  test('calls deleteImage for remote URLs', async () => {
    apiFetch.mockResolvedValueOnce({ ok: true });
    await deleteProfileImage('https://cdn.example.com/pic.jpg');
    expect(apiFetch).toHaveBeenCalledWith('/images/deleteImage', {
      method: 'POST',
      body: JSON.stringify({ imageUrl: 'https://cdn.example.com/pic.jpg' }),
    });
  });
});
