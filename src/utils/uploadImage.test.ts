import { deleteProfileImage, uploadProfileImage } from './uploadImage';

jest.mock('../api/client', () => ({
  apiFetch: jest.fn(),
}));

const { apiFetch } = jest.requireMock('../api/client') as {
  apiFetch: jest.Mock;
};

describe('uploadProfileImage', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('rejects unsupported content types', async () => {
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Please upload a JPEG, PNG, or WebP image'
    );
  });

  test('uploads via presigned URL and returns imageUrl', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({
        uploadUrl: 'https://s3.example.com/upload',
        imageUrl: 'https://cdn.example.com/pic.jpg',
      }),
    });
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true, status: 200 });

    const file = new File(['abc'], 'pic.jpg', { type: 'image/jpeg' });
    await expect(uploadProfileImage(file)).resolves.toBe('https://cdn.example.com/pic.jpg');

    expect(apiFetch).toHaveBeenCalledWith('/images/presignUpload', {
      method: 'POST',
      body: JSON.stringify({ contentType: 'image/jpeg' }),
    });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://s3.example.com/upload',
      expect.objectContaining({
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': 'image/jpeg' },
      })
    );
  });

  test('throws when presign response is incomplete', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({ uploadUrl: 'https://s3.example.com/upload' }),
    });

    const file = new File(['abc'], 'pic.png', { type: 'image/png' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Upload preparation returned an invalid response'
    );
  });

  test('throws when S3 PUT fails', async () => {
    apiFetch.mockResolvedValueOnce({
      json: async () => ({
        uploadUrl: 'https://s3.example.com/upload',
        imageUrl: 'https://cdn.example.com/pic.jpg',
      }),
    });
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: false, status: 403 });

    const file = new File(['abc'], 'pic.webp', { type: 'image/webp' });
    await expect(uploadProfileImage(file)).rejects.toThrow(
      'Upload to s3.example.com failed with status 403'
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
