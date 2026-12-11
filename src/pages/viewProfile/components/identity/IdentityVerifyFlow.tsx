import React, { useEffect, useRef, useState } from 'react';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import { ApiError, apiFetch } from '../../../../api/client';
import { PrimaryButton } from '../../../../components/ui';
import { compareIdentityPhotos, type FaceCheck } from './faceMatch';
import './IdentityVerifyFlow.css';

export type IdentityVerifiedPatch = {
  isVerified: true;
  identityVerified: true;
  verificationStatus: 'complete';
  identityVerifiedAt: string;
};

type IdentityVerifyFlowProps = {
  verified: boolean;
  onVerified: (patch: IdentityVerifiedPatch) => void;
};

type Step =
  | 'intro'
  | 'selfie'
  | 'id'
  | 'checking'
  | 'confirmed'
  | 'mismatch'
  | 'noface'
  | 'error';

type FacingMode = 'user' | 'environment';

function readError(err: unknown): string {
  if (err instanceof ApiError) return err.message || 'Could not finish verification.';
  if (err instanceof Error && err.message) return err.message;
  return 'Could not finish verification.';
}

function captureFrame(video: HTMLVideoElement, mirror: boolean): string | null {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  if (mirror) {
    context.translate(width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read that photo.'));
    };
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.readAsDataURL(file);
  });
}

function LiveCamera({
  facing,
  mirror,
  onReady,
  onError,
}: {
  facing: FacingMode;
  mirror: boolean;
  onReady: (video: HTMLVideoElement | null) => void;
  onError: (message: string | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        onError('This browser cannot open the camera.');
        onReady(null);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        if (!cancelled) {
          onError(null);
          onReady(video);
        }
      } catch {
        if (!cancelled) {
          onError(
            facing === 'user'
              ? 'Allow camera access to take your selfie.'
              : 'Allow camera access, or choose a photo of your ID instead.'
          );
          onReady(null);
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      onReady(null);
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, [facing, onError, onReady]);

  return (
    <video
      ref={videoRef}
      className={mirror ? 'pp-verify__video pp-verify__video--mirror' : 'pp-verify__video'}
      autoPlay
      muted
      playsInline
    />
  );
}

function CaptureStep({
  title,
  hint,
  facing,
  guide,
  mirror,
  allowLibrary,
  onUse,
}: {
  title: string;
  hint: string;
  facing: FacingMode;
  guide: 'oval' | 'card';
  mirror: boolean;
  allowLibrary: boolean;
  onUse: (dataUrl: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [libraryError, setLibraryError] = useState<string | null>(null);

  const handleReady = React.useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;
    setReady(Boolean(video));
  }, []);

  const handleError = React.useCallback((message: string | null) => {
    setCameraError(message);
  }, []);

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const frame = captureFrame(video, mirror);
    if (frame) setPreview(frame);
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setLibraryError(null);
      setPreview(await readImageFile(file));
    } catch (err) {
      setLibraryError(readError(err));
    }
  };

  return (
    <div className="pp-verify">
      <p className="pp-verify__hint">{title}</p>
      <div className="pp-verify__stage">
        {preview ? (
          <img className="pp-verify__still" src={preview} alt="" />
        ) : (
          <LiveCamera
            key={cameraAttempt}
            facing={facing}
            mirror={mirror}
            onReady={handleReady}
            onError={handleError}
          />
        )}
        {!preview ? (
          <div
            className={`pp-verify__guide pp-verify__guide--${guide}`}
            aria-hidden
          />
        ) : null}
      </div>
      <p className="pp-verify__hint">{libraryError || cameraError || hint}</p>
      {preview ? (
        <div className="pp-verify__actions">
          <PrimaryButton type="button" fullWidth onClick={() => onUse(preview)}>
            Use photo
          </PrimaryButton>
          <PrimaryButton
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => setPreview(null)}
          >
            Retake
          </PrimaryButton>
        </div>
      ) : (
        <>
          {cameraError ? (
            <PrimaryButton
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => {
                setCameraError(null);
                setCameraAttempt((attempt) => attempt + 1);
              }}
            >
              Try camera again
            </PrimaryButton>
          ) : (
            <div className="pp-verify__shutter-row">
              <button
                type="button"
                className="pp-verify__shutter"
                aria-label="Take photo"
                disabled={!ready}
                onClick={takePhoto}
              >
                <span />
              </button>
            </div>
          )}
          {allowLibrary ? (
            <label className="pp-verify__file">
              Choose from library
              <input type="file" accept="image/*" onChange={onFile} />
            </label>
          ) : null}
        </>
      )}
    </div>
  );
}

function IdentityVerifyFlow({ verified, onVerified }: IdentityVerifyFlowProps) {
  const [step, setStep] = useState<Step>(verified ? 'confirmed' : 'intro');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (verified) setStep('confirmed');
  }, [verified]);

  const finish = async (selfieUrl: string, idUrl: string) => {
    setStep('checking');
    setMessage(null);
    try {
      const result: FaceCheck = await compareIdentityPhotos(selfieUrl, idUrl);
      if (result !== 'match') {
        setSelfie(null);
        setStep(result === 'mismatch' ? 'mismatch' : 'noface');
        return;
      }
      const response = await apiFetch('/auth/verifyIdentity', {
        method: 'POST',
        body: JSON.stringify({ success: true, source: 'settings' }),
      });
      const body = (await response.json()) as { identityVerifiedAt?: string };
      onVerified({
        isVerified: true,
        identityVerified: true,
        verificationStatus: 'complete',
        identityVerifiedAt: body.identityVerifiedAt || new Date().toISOString(),
      });
      setSelfie(null);
      setStep('confirmed');
    } catch (err) {
      setMessage(readError(err));
      setSelfie(null);
      setStep('error');
    }
  };

  if (step === 'confirmed') {
    return (
      <div className="pp-verify">
        <div className="pp-verify__result">
          <span className="pp-verify__mark" aria-hidden>
            <VerifiedRoundedIcon />
          </span>
          <p className="pp-verify__lead">
            You’re verified. The badge shows next to your name and age.
          </p>
        </div>
      </div>
    );
  }

  if (step === 'intro') {
    return (
      <div className="pp-verify">
        <p className="pp-verify__lead">
          Take a live selfie, then a photo of your ID. We compare them on this
          phone and don’t keep the photos.
        </p>
        <ol className="pp-verify__steps">
          <li>
            <span className="pp-verify__step-index">1</span>
            Center your face
          </li>
          <li>
            <span className="pp-verify__step-index">2</span>
            Photograph your ID
          </li>
          <li>
            <span className="pp-verify__step-index">3</span>
            You’re verified
          </li>
        </ol>
        <PrimaryButton type="button" fullWidth onClick={() => setStep('selfie')}>
          Continue
        </PrimaryButton>
      </div>
    );
  }

  if (step === 'selfie') {
    return (
      <CaptureStep
        title="Step 1 of 2"
        hint="Fit your face in the oval, then tap the shutter."
        facing="user"
        guide="oval"
        mirror
        allowLibrary={false}
        onUse={(dataUrl) => {
          setSelfie(dataUrl);
          setStep('id');
        }}
      />
    );
  }

  if (step === 'id') {
    return (
      <CaptureStep
        title="Step 2 of 2"
        hint="Front of a government ID, all four corners in frame."
        facing="environment"
        guide="card"
        mirror={false}
        allowLibrary
        onUse={(dataUrl) => {
          if (selfie) void finish(selfie, dataUrl);
        }}
      />
    );
  }

  if (step === 'checking') {
    return (
      <div className="pp-verify" role="status" aria-live="polite">
        <p className="pp-verify__status">Comparing your photos…</p>
        <div className="pp-verify__bar" aria-hidden>
          <span />
        </div>
      </div>
    );
  }

  const failure =
    step === 'mismatch'
      ? 'Those photos don’t look like the same person. Try again in brighter light, with your face uncovered.'
      : step === 'noface'
        ? 'We need a clear face in both the selfie and the ID photo.'
        : message || 'Could not finish verification. Try again.';

  return (
    <div className="pp-verify">
      <p className="pp-verify__lead" role="alert">
        {failure}
      </p>
      <PrimaryButton type="button" fullWidth onClick={() => setStep('selfie')}>
        Try again
      </PrimaryButton>
    </div>
  );
}

export default IdentityVerifyFlow;
