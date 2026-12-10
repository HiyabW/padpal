import React from 'react';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { PrimaryButton } from '../../../../components/ui';
import Camera from './components/Camera';
import './CameraCaptureSheet.css';

export type CameraCaptureSheetProps = {
  open: boolean;
  onClose: () => void;
  url: string | null;
  setUrl: React.Dispatch<React.SetStateAction<string | null>>;
  onSave: () => void;
};

/**
 * Tokenized camera capture sheet (KAN-88) — replaces react-bootstrap Modal.
 */
function CameraCaptureSheet({
  open,
  onClose,
  url,
  setUrl,
  onSave,
}: CameraCaptureSheetProps) {
  if (!open) return null;

  return (
    <div className="pp-camera-sheet" role="presentation">
      <button
        type="button"
        className="pp-camera-sheet__backdrop"
        aria-label="Close camera"
        onClick={onClose}
      />
      <div
        className="pp-camera-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-camera-sheet-title"
      >
        <header className="pp-camera-sheet__header">
          <button
            type="button"
            className="pp-camera-sheet__close"
            aria-label="Close camera"
            onClick={onClose}
          >
            <CloseRoundedIcon sx={{ fontSize: 'var(--pp-icon-md)' }} />
          </button>
          <h2 id="pp-camera-sheet-title">Say cheese!</h2>
          <span className="pp-camera-sheet__spacer" aria-hidden="true" />
        </header>

        <div className="pp-camera-sheet__body">
          <p className="pp-camera-sheet__hint">
            Take a clear photo of yourself in a well-lit room.
          </p>
          <Camera url={url} setUrl={setUrl} />
          <PrimaryButton
            type="button"
            onClick={onSave}
            disabled={!url}
            fullWidth
          >
            Save
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export default CameraCaptureSheet;
