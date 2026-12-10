import { deleteProfileImage, uploadProfileImage } from './uploadImage';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('./compressImage', () => ({
  compressImageFile: jest.fn(async (file: File) => file),
}));

const { apiFetch } = jest.requireMock('../api/client') as {
  apiFetch: jest.Mock;
};

describe('uploadProfileImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects unsupported content types', async () => {
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Please upload a JPEG, PNG, or WebP image'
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
