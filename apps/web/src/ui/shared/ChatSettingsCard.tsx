import type { DictionaryKey } from '../../i18n';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';
import { isStillApplied, settingLabelKeys, type Adjustment } from './chatAdjustment';

interface Props {
  adjustment: Adjustment;
  onAccept: () => void;
  onRefuse: () => void;
  onCancel: () => void;
}

const TITLES: Record<Adjustment['status'], DictionaryKey> = {
  proposed: 'chat.settings.proposed',
  applied: 'chat.settings.applied',
  cancelled: 'chat.settings.cancelled',
  refused: 'chat.settings.refused',
};

/** Réglages d'écran dans la conversation : à accepter, à refuser, ou à annuler. */
export function ChatSettingsCard({ adjustment, onAccept, onRefuse, onCancel }: Props) {
  const { state, t } = useSession();
  const { settings, status } = adjustment;
  return (
    <div className="suggestion" role="group" aria-label={t(TITLES[status])}>
      <b>{t(TITLES[status])}</b>
      {status === 'proposed' || status === 'applied' ? (
        <ul className="chat__settings">
          {settingLabelKeys(settings).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      ) : null}
      {status === 'proposed' ? (
        <div className="suggestion__actions">
          <Button variant="success" grow onClick={onAccept}>
            {t('chat.settings.accept')}
          </Button>
          <Button grow onClick={onRefuse}>
            {t('chat.settings.refuse')}
          </Button>
        </div>
      ) : null}
      {status === 'applied' && isStillApplied(settings, state) ? (
        <div className="suggestion__actions">
          <Button grow onClick={onCancel}>
            {t('chat.settings.cancel')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
