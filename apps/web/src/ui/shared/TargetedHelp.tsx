import { PinoAssistant } from './PinoAssistant';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { DRAFT_CODE_DIGITS, DRAFT_CODE_PREFIX } from '@pastalavista/shared';
import type { ActiveHelp } from '../../adaptation/context/targetedHelp';
import { useTargetedHelp } from '../../adaptation/provider/TargetedHelpProvider';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';
import { OrderRecap } from './OrderRecap';

const CODE_EXAMPLE = `${DRAFT_CODE_PREFIX}${'1234567890'.slice(0, DRAFT_CODE_DIGITS)}`;

/** Onde brève à l'endroit touché : l'appui a été vu. Décorative et traversable. */
function TapEcho({ point }: { point: NonNullable<ActiveHelp['point']> }) {
  return createPortal(
    <span className="tap-echo" aria-hidden="true" style={{ left: point.x, top: point.y }} />,
    document.body,
  );
}

function Advice({ help, onClose }: { help: ActiveHelp; onClose: () => void }) {
  const { dispatch, t } = useSession();
  const [recapShown, setRecapShown] = useState(false);
  const { action, message } = help.rule;

  function openHelp() {
    onClose();
    dispatch({ type: 'requestHelp', requested: true });
  }

  return (
    <>
      <p>
        {t(message, {
          prefix: DRAFT_CODE_PREFIX,
          digits: DRAFT_CODE_DIGITS,
          example: CODE_EXAMPLE,
        })}
      </p>
      {recapShown ? <OrderRecap /> : null}
      <div className="targeted-help__actions">
        {action === 'open-help' ? (
          <Button variant="success" onClick={openHelp}>
            {t('targetedHelp.openHelp')}
          </Button>
        ) : null}
        {action === 'show-recap' && !recapShown ? (
          <Button variant="success" onClick={() => setRecapShown(true)}>
            {t('targetedHelp.showRecap')}
          </Button>
        ) : null}
        <Button onClick={onClose}>{t('common.close')}</Button>
      </div>
      {help.point ? <TapEcho point={help.point} /> : null}
    </>
  );
}

/**
 * Emplacement du conseil ciblé, entre le contenu et la barre d'action : les boutons critiques ne
 * bougent pas et le focus reste où il est. La zone annoncée existe avant le message, pour les
 * lecteurs d'écran ; ses appuis ne comptent dans aucun signal (`data-help-offer`).
 */
export function TargetedHelp({ suspended = false }: { suspended?: boolean }) {
  const { help, close } = useTargetedHelp();
  // Un autre guidage occupe l'écran : le conseil se tait, sans être considéré comme refermé
  const shown = suspended ? null : help;

  return (
    <div className="targeted-help-live" aria-live="polite" data-help-offer>
      {shown ? (
        <div className="targeted-help" data-targeted-help={shown.rule.id}>
          <PinoAssistant pose="help" />
          <Advice key={shown.rule.id} help={shown} onClose={close} />
        </div>
      ) : null}
    </div>
  );
}
