import { apiFetch } from '../api/client';
import type { ImageUploadResponse } from '../api/types';
import { compressImageFile } from './compressImage';

const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function uploadProfileImage(file: File): Promise<string> {
  if (!file) {
    throw new Error('No file selected');
  }

  if (!ALLOWED_CONTENT_TYPES.has(file.type)) {
    throw new Error('Please upload a JPEG, PNG, or WebP image');
  }

  const uploadFile = await compressImageFile(file);

  const body = new FormData();
  // Normalize to Blob for environments where File isn't accepted by FormData (jsdom).
  const blob =
    uploadFile instanceof Blob
      ? uploadFile
      : new Blob([uploadFile as unknown as BlobPart], {
          type: 'image/jpeg',
        });
  const filename =
    (typeof File !== 'undefined' &&
      uploadFile instanceof File &&
      uploadFile.name) ||
    'photo.jpg';
  body.append('file', blob, filename);

  const uploadResponse = await apiFetch('/images/upload', {
    method: 'POST',
    body,
  });

  const { imageUrl } = (await uploadResponse.json()) as ImageUploadResponse;

  if (!imageUrl) {
    throw new Error('Upload returned an invalid response');
  }

  return imageUrl;
}

export async function deleteProfileImage(imageUrl?: string | null): Promise<void> {
  if (!imageUrl || imageUrl.startsWith('data:')) {
    return;
  }

  await apiFetch('/images/deleteImage', {
    method: 'POST',
    body: JSON.stringify({ imageUrl }),
  });
}
