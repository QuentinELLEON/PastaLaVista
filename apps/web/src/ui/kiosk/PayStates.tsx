import { PinoAssistant } from '../shared/PinoAssistant';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../state/SessionProvider';
import { useEndSession } from '../hooks/useEndSession';
import { Button } from '../shared/Button';
import { KIOSK_PATHS } from './kioskPaths';

/** Panier vidé au paiement : l'écran le dit et ramène au menu. */
export function EmptyPayCart() {
  const { t } = useSession();
  const navigate = useNavigate();
  return (
    <section className="card k-stack k-empty">
      <PinoAssistant pose="empty" />
      <p role="status">{t('cart.empty')}</p>
      <Button variant="primary" onClick={() => navigate(KIOSK_PATHS.menu)}>
        {t('phone.menu')}
      </Button>
    </section>
  );
}

/** Commande expirée ou déjà payée : réessayer ne sert à rien, on propose de repartir. */
export function RestartOrder() {
  const { state, t } = useSession();
  const endSession = useEndSession();
  if (state.draftProblem === 'none') return null;
  return (
    <Button variant="primary" onClick={() => endSession()}>
      {t('retrieve.restart')}
    </Button>
  );
}
