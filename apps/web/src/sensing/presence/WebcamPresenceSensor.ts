import { partyFromFaces } from './faceProximity';
import type { Party, PresenceSensor } from './PresenceSensor';
import { WEBCAM_PRESENCE } from './webcam.config';

export type CameraStatus = 'starting' | 'active' | 'refused' | 'unavailable';

export interface FaceCounter {
  /** Largeurs en pixels des visages de l'image courante : rien d'autre ne sort du détecteur. */
  faceWidths(video: HTMLVideoElement, timestampMs: number): number[];
  close(): void;
}

/** Accès au navigateur, remplaçables par des objets factices dans les tests. */
export interface WebcamDependencies {
  loadDetector(): Promise<FaceCounter>;
  openCamera(): Promise<MediaStream>;
  createVideo(stream: MediaStream): Promise<HTMLVideoElement>;
}

const REFUSAL_ERRORS = new Set(['NotAllowedError', 'SecurityError']);
const HAVE_CURRENT_DATA = 2;

const isRefusal = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'name' in error &&
  REFUSAL_ERRORS.has(String(error.name));

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

/**
 * Compte les personnes proches avec la webcam, entièrement dans le navigateur. Aucune image n'est
 * conservée, envoyée ni journalisée. Se désabonner coupe la caméra.
 */
export class WebcamPresenceSensor implements PresenceSensor {
  constructor(
    private readonly browser: WebcamDependencies,
    private readonly onStatus: (status: CameraStatus) => void,
    private readonly config: { intervalMs: number; minFaceWidthRatio: number } = WEBCAM_PRESENCE,
  ) {}

  subscribe(onReading: (party: Party) => void): () => void {
    let stopped = false;
    const releases: (() => void)[] = [];
    const release = () => {
      while (releases.length > 0) releases.pop()?.();
    };
    // Une panne ou un refus ne retire aucun service : la présence redevient inconnue
    const fail = (status: 'refused' | 'unavailable') => {
      if (stopped) return;
      release();
      onReading('unknown');
      this.onStatus(status);
    };
    /** Garde de quoi libérer la ressource ; la libère aussitôt si l'arrêt est déjà demandé. */
    const hold = (free: () => void) => {
      releases.push(free);
      if (stopped) release();
      return !stopped;
    };

    const start = async () => {
      // Le détecteur d'abord : rien n'est filmé tant que tout n'est pas prêt
      const detector = await this.browser.loadDetector();
      if (!hold(() => detector.close())) return;
      const stream = await this.browser.openCamera();
      if (!hold(() => stopTracks(stream))) return;
      stream.getTracks().forEach((track) => {
        track.onended = () => fail('unavailable');
      });
      const video = await this.browser.createVideo(stream);
      const forgetVideo = () => {
        video.pause();
        video.srcObject = null;
      };
      if (!hold(forgetVideo)) return;

      const timer = setInterval(() => {
        if (video.readyState < HAVE_CURRENT_DATA) return;
        try {
          const widths = detector.faceWidths(video, performance.now());
          onReading(partyFromFaces(widths, video.videoWidth, this.config.minFaceWidthRatio));
        } catch {
          // L'échec est signalé au client par le statut ; rien n'est journalisé
          fail('unavailable');
        }
      }, this.config.intervalMs);
      hold(() => clearInterval(timer));
      this.onStatus('active');
    };

    onReading('unknown');
    this.onStatus('starting');
    start().catch((error: unknown) => fail(isRefusal(error) ? 'refused' : 'unavailable'));

    return () => {
      stopped = true;
      release();
    };
  }
}
