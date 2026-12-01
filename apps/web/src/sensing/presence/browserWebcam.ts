// Fichiers de MediaPipe et modèle servis par l'application elle-même, jamais par un CDN
import wasmLoaderUrl from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryUrl from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import modelUrl from './models/blaze_face_short_range.tflite?url';
import { WEBCAM_PRESENCE } from './webcam.config';
import {
  WebcamPresenceSensor,
  type CameraStatus,
  type WebcamDependencies,
} from './WebcamPresenceSensor';

const browserWebcam: WebcamDependencies = {
  async loadDetector() {
    // Importée à l'activation seulement : sans accord du client, la bibliothèque ne s'exécute pas
    const { FaceDetector } = await import('@mediapipe/tasks-vision');
    const detector = await FaceDetector.createFromOptions(
      { wasmLoaderPath: wasmLoaderUrl, wasmBinaryPath: wasmBinaryUrl },
      {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
        runningMode: 'VIDEO',
        minDetectionConfidence: WEBCAM_PRESENCE.minDetectionConfidence,
      },
    );
    return {
      faceWidths: (video, timestampMs) =>
        detector
          .detectForVideo(video, timestampMs)
          .detections.map((detection) => detection.boundingBox?.width ?? 0),
      close: () => detector.close(),
    };
  },
  async openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Caméra inaccessible');
    return navigator.mediaDevices.getUserMedia({ video: WEBCAM_PRESENCE.video, audio: false });
  },
  async createVideo(stream) {
    // Jamais ajoutée à la page : les images ne sont ni affichées ni enregistrées
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    return video;
  },
};

export const createWebcamSensor = (onStatus: (status: CameraStatus) => void) =>
  new WebcamPresenceSensor(browserWebcam, onStatus);
