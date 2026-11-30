import { describe, expect, it } from 'vitest';
import { InteractionRecorder } from '../../sensing/interaction/interactionRecorder';
import { detectDevice, type DeviceSignals } from './deviceDetection';
import { SignalCollector } from './signalCollector';

const base: DeviceSignals = {
  pathname: '/',
  kioskModeConfigured: false,
  kioskIdFromQr: null,
  coarsePointer: false,
  viewportWidth: 1280,
  override: null,
};

describe('detectDevice', () => {
  it('le mode borne configuré l’emporte sur la taille d’écran', () => {
    const result = detectDevice({
      ...base,
      kioskModeConfigured: true,
      coarsePointer: true,
      viewportWidth: 390,
    });
    expect(result).toEqual({ device: 'kiosk', reason: 'kiosk-mode' });
  });

  it('un identifiant de borne dans l’URL (QR code) signifie : smartphone', () => {
    const result = detectDevice({ ...base, kioskIdFromQr: 'kiosk-01', viewportWidth: 1920 });
    expect(result).toEqual({ device: 'smartphone', reason: 'kiosk-id-in-url' });
  });

  it('la route explicite décide avant la taille d’écran', () => {
    expect(
      detectDevice({ ...base, pathname: '/kiosk/menu', viewportWidth: 390, coarsePointer: true })
        .device,
    ).toBe('kiosk');
    expect(detectDevice({ ...base, pathname: '/m/menu', viewportWidth: 1920 }).device).toBe(
      'smartphone',
    );
  });

  it('sans route : tactile ET étroit = smartphone, un écran étroit seul ne suffit pas', () => {
    expect(detectDevice({ ...base, coarsePointer: true, viewportWidth: 390 })).toEqual({
      device: 'smartphone',
      reason: 'touch-and-narrow',
    });
    expect(detectDevice({ ...base, coarsePointer: false, viewportWidth: 390 })).toEqual({
      device: 'kiosk',
      reason: 'default',
    });
  });

  it('la surcharge de développement passe avant tout', () => {
    expect(detectDevice({ ...base, kioskModeConfigured: true, override: 'smartphone' })).toEqual({
      device: 'smartphone',
      reason: 'override',
    });
  });
});

describe('SignalCollector', () => {
  function makeCollector() {
    let now = 0;
    const collector = new SignalCollector(() => now);
    const recorder = new InteractionRecorder(() => now);
    recorder.subscribe((events) => collector.observe(events));
    const tap = () => recorder.click(document.createElement('button'));
    function enterScreen(screenId: string) {
      collector.enterScreen(screenId);
      recorder.enterScreen(screenId);
    }
    return { collector, recorder, advance: (ms: number) => (now += ms), tap, enterScreen };
  }

  it('mesure le délai entre actions relativement à la référence de l’écran', () => {
    const { collector, advance, tap, enterScreen } = makeCollector();
    enterScreen('compose:sauce');
    advance(25_000);
    tap();
    enterScreen('compose:toppings');
    advance(5000);
    tap();
    expect(collector.snapshot().actionDelays).toEqual([
      { delayMs: 25_000, referenceMs: 6475 },
      { delayMs: 5000, referenceMs: 7475 },
    ]);
  });

  it('ne garde que la fenêtre des dernières actions', () => {
    const { collector, advance, tap } = makeCollector();
    for (let i = 0; i < 7; i += 1) {
      advance(1000);
      tap();
    }
    expect(collector.snapshot().actionDelays).toHaveLength(4);
  });

  it('distingue actions, retours et taps ratés selon la cible du tap', () => {
    const { collector, recorder, tap } = makeCollector();
    const back = document.createElement('button');
    back.dataset.senseBack = 'rail';
    recorder.click(document.createElement('div'));
    tap();
    recorder.click(back);
    recorder.back('history');
    const snapshot = collector.snapshot();
    expect(snapshot.missedTaps).toBe(1);
    expect(snapshot.backAndForth).toBe(2);
    expect(snapshot.actionDelays).toHaveLength(2);
    expect(snapshot.cleanActionDelays).toHaveLength(0);
  });

  it('exclut un tap répété ou inactif de la fenêtre de rythme', () => {
    const { collector, recorder, tap, advance } = makeCollector();
    const button = document.createElement('button');
    tap();
    recorder.pointerDown(button, 100, 100);
    recorder.click(button);
    advance(100);
    recorder.pointerDown(button, 100, 100);
    recorder.click(button);
    expect(collector.snapshot().actionDelays).toHaveLength(3);
    expect(collector.snapshot().cleanActionDelays).toHaveLength(0);
    tap();
    button.disabled = true;
    recorder.pointerDown(button, 0, 0);
    expect(collector.snapshot().cleanActionDelays).toHaveLength(0);
  });

  it('conserve les appuis rapides sur un sélecteur de quantité actif', () => {
    const { collector, recorder, advance } = makeCollector();
    const quantity = document.createElement('button');
    quantity.dataset.senseRepeatable = '';
    for (let index = 0; index < 4; index += 1) {
      advance(200);
      recorder.pointerDown(quantity, 100, 100);
      recorder.click(quantity);
    }
    expect(collector.snapshot().cleanActionDelays).toHaveLength(4);
    expect(recorder.events().every((event) => event.type === 'tap')).toBe(true);
  });

  it('reset efface les signaux de la session et notifie les abonnés', () => {
    const { collector, recorder } = makeCollector();
    let notified = 0;
    collector.subscribe(() => (notified += 1));
    recorder.click(document.createElement('div'));
    collector.reset();
    expect(collector.snapshot().missedTaps).toBe(0);
    expect(notified).toBe(2);
  });
});
