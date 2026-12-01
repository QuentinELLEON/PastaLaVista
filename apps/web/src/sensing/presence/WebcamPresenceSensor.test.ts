import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { partyFromFaces } from './faceProximity';
import type { Party } from './PresenceSensor';
import {
  WebcamPresenceSensor,
  type CameraStatus,
  type WebcamDependencies,
} from './WebcamPresenceSensor';

const CONFIG = { intervalMs: 500, minFaceWidthRatio: 0.12 };
const FRAME_WIDTH = 640;
const NEAR = 160;
const FAR = 40;

/** Caméra et détecteur factices : aucune image, aucun navigateur, aucun réseau. */
function fakeWebcam(overrides: Partial<WebcamDependencies> = {}) {
  const track = { stop: vi.fn(), onended: null as null | (() => void) };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const video = {
    readyState: 4,
    videoWidth: FRAME_WIDTH,
    pause: vi.fn(),
    srcObject: stream as MediaStream | null,
  };
  const detector = { faceWidths: vi.fn((): number[] => []), close: vi.fn() };
  const deps: WebcamDependencies = {
    loadDetector: vi.fn(async () => detector),
    openCamera: vi.fn(async () => stream),
    createVideo: vi.fn(async () => video as unknown as HTMLVideoElement),
    ...overrides,
  };
  return { deps, track, detector, video };
}

function start(deps: WebcamDependencies) {
  const readings: Party[] = [];
  const statuses: CameraStatus[] = [];
  const sensor = new WebcamPresenceSensor(deps, (status) => statuses.push(status), CONFIG);
  const unsubscribe = sensor.subscribe((party) => readings.push(party));
  return { readings, statuses, unsubscribe };
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const nextFrame = () => vi.advanceTimersByTimeAsync(CONFIG.intervalMs);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('filtre de proximité', () => {
  it('ignore les petits visages au loin et n’affirme rien sans visage proche', () => {
    const party = (widths: number[]) => partyFromFaces(widths, FRAME_WIDTH, 0.12);
    expect(party([])).toBe('unknown');
    expect(party([FAR, FAR, FAR])).toBe('unknown');
    expect(party([NEAR, FAR, FAR])).toBe('alone');
    expect(party([NEAR, NEAR])).toBe('accompanied');
    expect(partyFromFaces([NEAR], 0, 0.12)).toBe('unknown');
  });
});

describe('WebcamPresenceSensor', () => {
  it('ne sort que unknown, alone ou accompanied', async () => {
    const webcam = fakeWebcam();
    const { readings, statuses } = start(webcam.deps);
    await settle();
    expect(statuses).toEqual(['starting', 'active']);

    for (const widths of [[NEAR], [NEAR, NEAR, FAR], [FAR]]) {
      webcam.detector.faceWidths.mockReturnValueOnce(widths);
      await nextFrame();
    }
    expect(readings).toEqual(['unknown', 'alone', 'accompanied', 'unknown']);
  });

  it('se désabonner coupe réellement la caméra et libère le détecteur', async () => {
    const webcam = fakeWebcam();
    const { unsubscribe } = start(webcam.deps);
    await settle();
    unsubscribe();

    expect(webcam.track.stop).toHaveBeenCalledOnce();
    expect(webcam.detector.close).toHaveBeenCalledOnce();
    expect(webcam.video.srcObject).toBeNull();
    await nextFrame();
    expect(webcam.detector.faceWidths).not.toHaveBeenCalled();
  });

  it('coupée avant la fin de l’ouverture, la caméra est arrêtée dès qu’elle répond', async () => {
    const track = { stop: vi.fn(), onended: null };
    let open!: (stream: MediaStream) => void;
    const webcam = fakeWebcam({
      openCamera: () => new Promise<MediaStream>((resolve) => (open = resolve)),
    });
    const { statuses, unsubscribe } = start(webcam.deps);
    await settle();
    unsubscribe();
    open({ getTracks: () => [track] } as unknown as MediaStream);
    await settle();

    expect(track.stop).toHaveBeenCalledOnce();
    expect(statuses).toEqual(['starting']);
    expect(webcam.deps.createVideo).not.toHaveBeenCalled();
  });

  it('coupée pendant le chargement du détecteur, elle n’ouvre jamais la caméra', async () => {
    const webcam = fakeWebcam();
    const { unsubscribe } = start(webcam.deps);
    unsubscribe();
    await settle();

    expect(webcam.deps.openCamera).not.toHaveBeenCalled();
    expect(webcam.detector.close).toHaveBeenCalledOnce();
  });

  it.each([
    ['NotAllowedError', 'refused'],
    ['NotFoundError', 'unavailable'],
  ])('%s : la présence reste inconnue', async (name, status) => {
    const webcam = fakeWebcam({
      openCamera: () => Promise.reject(Object.assign(new Error(), { name })),
    });
    const { readings, statuses } = start(webcam.deps);
    await settle();

    expect(statuses.at(-1)).toBe(status);
    expect(new Set(readings)).toEqual(new Set(['unknown']));
    expect(webcam.detector.close).toHaveBeenCalledOnce();
  });

  it('un modèle introuvable n’ouvre pas la caméra', async () => {
    const webcam = fakeWebcam({ loadDetector: () => Promise.reject(new Error('404')) });
    const { statuses } = start(webcam.deps);
    await settle();

    expect(statuses.at(-1)).toBe('unavailable');
    expect(webcam.deps.openCamera).not.toHaveBeenCalled();
  });

  it('une erreur de détection ou une caméra débranchée coupe tout', async () => {
    for (const breakIt of ['detection', 'track'] as const) {
      const webcam = fakeWebcam();
      const { readings, statuses } = start(webcam.deps);
      await settle();
      if (breakIt === 'detection') {
        webcam.detector.faceWidths.mockImplementation(() => {
          throw new Error('panne');
        });
        await nextFrame();
      } else {
        webcam.track.onended?.();
      }
      expect(statuses.at(-1)).toBe('unavailable');
      expect(readings.at(-1)).toBe('unknown');
      expect(webcam.track.stop).toHaveBeenCalledOnce();
    }
  });

  it('ne fait aucun appel réseau', async () => {
    const network = { fetch: vi.fn(), XMLHttpRequest: vi.fn(), WebSocket: vi.fn() };
    for (const [name, spy] of Object.entries(network)) vi.stubGlobal(name, spy);
    const sendBeacon = vi.fn();
    vi.stubGlobal('navigator', { sendBeacon });

    const webcam = fakeWebcam();
    webcam.detector.faceWidths.mockReturnValue([NEAR, NEAR]);
    const { unsubscribe } = start(webcam.deps);
    await settle();
    await nextFrame();
    unsubscribe();

    for (const spy of [...Object.values(network), sendBeacon]) expect(spy).not.toHaveBeenCalled();
  });
});
