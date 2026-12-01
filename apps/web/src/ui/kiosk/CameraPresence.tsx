import { useId, useState } from 'react';
import { useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { useT } from '../../state/SessionProvider';
import { Button } from '../shared/Button';
import './camera-presence.css';

const STATUS_TEXT = {
  starting: 'camera.starting',
  active: 'camera.active',
  refused: 'camera.refused',
  unavailable: 'camera.unavailable',
} as const;

/** Activation facultative : la finalité et la façon de refuser sont affichées AVANT toute captation. */
export function CameraPresenceControl() {
  const t = useT();
  const { camera } = useAdaptation();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  if (camera.status !== 'off') return null;

  return (
    <div className="k-stack k-camera-control">
      <Button block aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
        {t('camera.entry')}
      </Button>
      <section
        id={panelId}
        className="card k-camera-info"
        aria-label={t('camera.title')}
        hidden={!open}
      >
        <h2>{t('camera.title')}</h2>
        <p>{t('camera.purpose')}</p>
        <p>{t('camera.privacy')}</p>
        <p>{t('camera.choice')}</p>
        <div className="k-camera-info__actions">
          <Button
            onClick={() => {
              setOpen(false);
              camera.start();
            }}
          >
            {t('camera.enable')}
          </Button>
          <Button onClick={() => setOpen(false)}>{t('camera.decline')}</Button>
        </div>
      </section>
    </div>
  );
}

/** Présent sur tous les écrans tant que la caméra est sollicitée : elle n'est jamais cachée. */
export function CameraIndicator() {
  const t = useT();
  const { camera } = useAdaptation();
  if (camera.status === 'off') return null;
  const running = camera.status === 'starting' || camera.status === 'active';

  return (
    <aside className="k-camera-indicator" data-running={running || undefined}>
      <p role="status">
        {running ? <span aria-hidden="true">● </span> : null}
        {t(STATUS_TEXT[camera.status])}
      </p>
      <Button onClick={camera.stop}>{t(running ? 'camera.stop' : 'common.close')}</Button>
    </aside>
  );
}
