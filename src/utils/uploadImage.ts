import { apiFetch } from '../api/client';
import type { ImageUploadResponse } from '../api/types';
import { compressImageFile } from './compressImage';

const UPLOADABLE_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const HEIC_CONTENT_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

function isLikelyHeic(file: File): boolean {
  const type = (file.type || '').toLowerCase();
  if (HEIC_CONTENT_TYPES.has(type)) {
    return true;
  }
  // iOS Photos sometimes omits MIME type and only keeps the .heic name.
  if (!type || type === 'application/octet-stream') {
    return /\.hei[cf]$/i.test(file.name || '');
  }
  return false;
}

function isUploadableImage(file: File): boolean {
  return UPLOADABLE_CONTENT_TYPES.has((file.type || '').toLowerCase());
}

export async function uploadProfileImage(file: File): Promise<string> {
  if (!file) {
    throw new Error('No file selected');
  }

  const type = (file.type || '').toLowerCase();
  const accepted =
    isUploadableImage(file) ||
    isLikelyHeic(file) ||
    type.startsWith('image/');

  if (!accepted) {
    throw new Error('Please upload a JPEG, PNG, WebP, or iPhone (HEIC) image');
  }

  // HEIC (and other camera formats) → JPEG via canvas on iOS Safari.
  const uploadFile = await compressImageFile(file, {
    // Always re-encode HEIC; never upload the original container.
    forceJpeg: isLikelyHeic(file) || !isUploadableImage(file),
  });

  if (!isUploadableImage(uploadFile)) {
    throw new Error(
      'Could not convert this iPhone photo. Try choosing “Most Compatible” in Settings → Camera, or export as JPEG.'
    );
  }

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
