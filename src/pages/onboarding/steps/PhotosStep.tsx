/**
 * @fileoverview Photos step: pick, compress and upload up to MAX_ONBOARDING_PHOTOS photos.
 */

import React, { useRef, useState } from 'react';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CircularProgress from '@mui/material/CircularProgress';
import {
  deleteProfileImage,
  uploadProfileImage,
} from '../../../utils/uploadImage';
import { MAX_ONBOARDING_PHOTOS } from '../steps';
import './steps.css';

export type PhotosStepProps = {
  value: string[];
  error?: string;
  onChange: (urls: string[]) => void;
};

/**
 * Photo grid with add and remove.
 * @param props - Uploaded URLs, error and onChange.
 * @returns The step body.
 */
function PhotosStep({ value, error = '', onChange }: PhotosStepProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState('');

  const slots = Array.from({ length: MAX_ONBOARDING_PHOTOS }, (_, index) => {
    return value[index] || '';
  });
  const filledCount = value.filter(Boolean).length;
  const remaining = MAX_ONBOARDING_PHOTOS - filledCount;
  const canAdd = remaining > 0 && !uploading;

  /**
   * Opens the file picker.
   */
  const pickFile = () => {
    if (!canAdd) return;
    inputRef.current?.click();
  };

  /**
   * Uploads the picked files into the free slots.
   * @param event - File input change.
   * @returns Resolves when uploads finish.
   */
  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!selected.length || !canAdd) return;

    const files = selected.slice(0, remaining);
    setLocalError('');
    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        uploaded.push(await uploadProfileImage(file));
      }
      onChange(
        [...value.filter(Boolean), ...uploaded].slice(0, MAX_ONBOARDING_PHOTOS)
      );
    } catch (err) {
      if (uploaded.length) {
        onChange(
          [...value.filter(Boolean), ...uploaded].slice(0, MAX_ONBOARDING_PHOTOS)
        );
      }
      setLocalError(
        err instanceof Error ? err.message : 'Could not upload photo'
      );
    } finally {
      setUploading(false);
    }
  };

  /**
   * Removes the photo in a slot.
   * @param index - Slot index.
   * @returns Resolves when done.
   */
  const removeAt = async (index: number) => {
    const removed = slots[index];
    if (!removed) return;
    const next = value.filter((url) => url !== removed);
    onChange(next);
    try {
      await deleteProfileImage(removed);
    } catch {
      // Keep UI in sync even if remote delete fails.
    }
  };

  const message = error || localError;

  return (
    <div className="pp-onboarding-step pp-onboarding-step--stack pp-onboarding-photos">
      <div className="pp-onboarding-photos__grid" role="list">
        {slots.map((url, index) => (
          <div
            key={`photo-slot-${index}`}
            className={`pp-onboarding-photos__slot${
              url ? ' pp-onboarding-photos__slot--filled' : ''
            }`}
            role="listitem"
          >
            {url ? (
              <>
                <img src={url} alt={`Profile photo ${index + 1}`} />
                <button
                  type="button"
                  className="pp-onboarding-photos__remove"
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => {
                    void removeAt(index);
                  }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </button>
              </>
            ) : index === filledCount ? (
              <button
                type="button"
                className="pp-onboarding-photos__add"
                onClick={pickFile}
                disabled={!canAdd}
                aria-label={
                  remaining > 1
                    ? `Add up to ${remaining} photos`
                    : 'Add photo'
                }
              >
                {uploading ? (
                  <CircularProgress size={28} color="inherit" />
                ) : (
                  <>
                    <AddCircleOutlineRoundedIcon />
                    <span>Add</span>
                  </>
                )}
              </button>
            ) : (
              <div className="pp-onboarding-photos__placeholder" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        className="pp-onboarding-photos__input"
        onChange={(event) => {
          void onFile(event);
        }}
      />

      <p className="pp-onboarding-step__hint">
        {filledCount}/{MAX_ONBOARDING_PHOTOS} · select up to {MAX_ONBOARDING_PHOTOS} at
        once · JPEG, PNG, WebP, or iPhone photos
      </p>
      {message ? (
        <p className="pp-onboarding-step__error" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export default PhotosStep;
