import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdaptationProvider,
  useAdaptation,
  type AdaptationInputs,
} from '../../adaptation/provider/AdaptationProvider';
import type { CameraStatus } from '../../sensing/presence/WebcamPresenceSensor';
import { SessionProvider } from '../../state/SessionProvider';
import { CameraIndicator, CameraPresenceControl } from './CameraPresence';

const inputs: AdaptationInputs = {
  device: 'kiosk',
  language: 'fr',
  customerId: null,
  customerOrderCount: 0,
  helpAnswer: 'none',
  helpRequested: false,
  highContrast: false,
  handoverReceived: false,
  draftProblem: 'none',
};

/** Capteur factice : note chaque ouverture et chaque coupure de la « caméra ». */
function fakeCamera(status: CameraStatus = 'active') {
  const stop = vi.fn();
  const subscribe = vi.fn();
  const factory = vi.fn((onStatus: (next: CameraStatus) => void) => ({
    subscribe: () => {
      subscribe();
      onStatus(status);
      return stop;
    },
  }));
  return { factory, subscribe, stop };
}

function EndSession() {
  const { resetGuidance } = useAdaptation();
  return <button onClick={resetGuidance}>fin de session</button>;
}

const renderControls = (camera: ReturnType<typeof fakeCamera>) =>
  render(
    <MemoryRouter>
      <SessionProvider>
        <AdaptationProvider inputs={inputs} createCameraSensor={camera.factory}>
          <CameraIndicator />
          <CameraPresenceControl />
          <EndSession />
        </AdaptationProvider>
      </SessionProvider>
    </MemoryRouter>,
  );

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const openInfo = () => press('Compter les personnes par caméra (facultatif)');

afterEach(cleanup);

describe('détection par caméra à la borne', () => {
  it('est coupée par défaut : l’information précède toute captation et le refus est possible', () => {
    const camera = fakeCamera();
    renderControls(camera);
    expect(camera.factory).not.toHaveBeenCalled();

    openInfo();
    const info = screen.getByRole('region', { name: 'Comptage par caméra' });
    expect(info.textContent).toMatch(/aucune image n’est envoyée ni enregistrée/);
    expect(info.textContent).toMatch(/Vous pouvez refuser/);
    expect(camera.factory).not.toHaveBeenCalled();

    press('Ne pas activer');
    expect(camera.factory).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('activée, elle reste annoncée et se coupe à la demande', () => {
    const camera = fakeCamera();
    renderControls(camera);
    openInfo();
    press('Activer la caméra');

    expect(camera.subscribe).toHaveBeenCalledOnce();
    expect(screen.getByRole('status').textContent).toMatch(/Caméra active/);

    press('Couper la caméra');
    expect(camera.stop).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('est coupée à la fin de la session', () => {
    const camera = fakeCamera();
    renderControls(camera);
    openInfo();
    press('Activer la caméra');
    press('fin de session');

    expect(camera.stop).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('un refus est expliqué sans retirer de service', () => {
    renderControls(fakeCamera('refused'));
    openInfo();
    press('Activer la caméra');

    expect(screen.getByRole('status').textContent).toMatch(/La borne fonctionne sans elle/);
    press('Fermer');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
