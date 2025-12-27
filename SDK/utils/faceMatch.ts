import * as faceapi from 'face-api.js';

export async function loadFaceApiModels() {
  const MODEL_URL = '/models';
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
}

export async function getFaceDescriptor(blob: Blob | File): Promise<Float32Array | null> {
  try {
    const imageDataUrl = await blobToDataURL(blob);
    const img = await loadImage(imageDataUrl);

    const detection = await faceapi
      .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    return detection?.descriptor || null;
  } catch (error) {
    console.error("Face descriptor error:", error);
    return null;
  }
}

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export function compareDescriptors(desc1: Float32Array, desc2: Float32Array, threshold = 0.5) {
  const distance = faceapi.euclideanDistance(desc1, desc2);
  return {
    match: distance < threshold,
    distance,
  };
}
