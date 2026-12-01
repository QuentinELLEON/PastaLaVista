/** Réglages de la détection par webcam : hypothèses à calibrer sur la borne. */
export const WEBCAM_PRESENCE = {
  /** La détection est synchrone : deux images par seconde suffisent à la stabilisation. */
  intervalMs: 500,
  /** Un visage plus étroit que cette part de l'image est jugé lointain (file d'attente). */
  minFaceWidthRatio: 0.12,
  minDetectionConfidence: 0.5,
  video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
} as const;
