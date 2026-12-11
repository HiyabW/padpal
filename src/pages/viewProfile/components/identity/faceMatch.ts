/** Euclidean cutoff used by the survey face-api.js helper. */
export const FACE_MATCH_MAX_DISTANCE = 0.6;

export type FaceCheck = 'match' | 'mismatch' | 'no-face';

export function faceCheckFromDetections(
  selfieFaces: number,
  idFaces: number,
  distance: number | null
): FaceCheck {
  if (selfieFaces < 1 || idFaces < 1 || distance == null || Number.isNaN(distance)) {
    return 'no-face';
  }
  return distance < FACE_MATCH_MAX_DISTANCE ? 'match' : 'mismatch';
}

type DetectedFace = {
  descriptor: Float32Array;
};

type FaceApiModule = {
  nets: {
    ssdMobilenetv1: { loadFromUri: (url: string) => Promise<void> };
    faceLandmark68Net: { loadFromUri: (url: string) => Promise<void> };
    faceRecognitionNet: { loadFromUri: (url: string) => Promise<void> };
  };
  fetchImage: (url: string) => Promise<HTMLImageElement>;
  detectAllFaces: (input: HTMLImageElement) => {
    withFaceLandmarks: () => {
      withFaceDescriptors: () => Promise<DetectedFace[]>;
    };
  };
  euclideanDistance: (a: Float32Array, b: Float32Array) => number;
};

let modelsReady: Promise<FaceApiModule> | null = null;

function loadModels(): Promise<FaceApiModule> {
  if (!modelsReady) {
    modelsReady = (async () => {
      const faceapi = (await import('face-api.js')) as unknown as FaceApiModule;
      const modelUrl = `${process.env.PUBLIC_URL || ''}/models`;
      await faceapi.nets.ssdMobilenetv1.loadFromUri(modelUrl);
      await faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl);
      await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl);
      return faceapi;
    })().catch((err) => {
      modelsReady = null;
      throw err;
    });
  }
  return modelsReady;
}

/** Compare a live selfie to an ID photo on device. Photos are not uploaded. */
export async function compareIdentityPhotos(
  selfieDataUrl: string,
  idDataUrl: string
): Promise<FaceCheck> {
  const faceapi = await loadModels();
  const [selfie, idPhoto] = await Promise.all([
    faceapi.fetchImage(selfieDataUrl),
    faceapi.fetchImage(idDataUrl),
  ]);
  const [selfieFaces, idFaces] = await Promise.all([
    faceapi.detectAllFaces(selfie).withFaceLandmarks().withFaceDescriptors(),
    faceapi.detectAllFaces(idPhoto).withFaceLandmarks().withFaceDescriptors(),
  ]);
  if (!selfieFaces.length || !idFaces.length) {
    return faceCheckFromDetections(selfieFaces.length, idFaces.length, null);
  }
  const distance = faceapi.euclideanDistance(
    selfieFaces[0].descriptor,
    idFaces[0].descriptor
  );
  return faceCheckFromDetections(1, 1, distance);
}
