import { apiFetch } from '../api/client';
import type { PresignUploadResponse } from '../api/types';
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

  const contentType = ALLOWED_CONTENT_TYPES.has(uploadFile.type)
    ? uploadFile.type
    : 'image/jpeg';

  const presignResponse = await apiFetch('/images/presignUpload', {
    method: 'POST',
    body: JSON.stringify({ contentType }),
  });

  const { uploadUrl, imageUrl } = (await presignResponse.json()) as PresignUploadResponse;

  if (!uploadUrl || !imageUrl) {
    throw new Error('Upload preparation returned an invalid response');
  }

  const uploadHost = new URL(uploadUrl).host;

  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: uploadFile,
      headers: {
        'Content-Type': contentType,
      },
    });
  } catch {
    throw new Error(
      `Upload to ${uploadHost} was blocked (network or CORS). Check the S3 bucket region matches AWS_REGION.`
    );
  }

  if (!uploadResponse.ok) {
    throw new Error(`Upload to ${uploadHost} failed with status ${uploadResponse.status}`);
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
