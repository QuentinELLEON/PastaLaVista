import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { hasPlateSelections, type DraftStatus } from '@pastalavista/shared';
import { cartTotals } from '../../domain/cart/cart';
import { orderApi } from '../../services/api';
import { formatPrice } from '../../shared/format';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { Button } from '../shared/Button';
import { NutritionBadge } from '../shared/NutritionBadge';

/** Statuts d'une commande encore à terminer : ni payée, ni expirée. */
const OPEN_STATUSES: readonly DraftStatus[] = ['draft', 'retrieved'];

/**
 * Le smartphone ne sait pas qu'on a payé à la borne : on demande au serveur avant d'annoncer
 * une commande « en cours ». Sans réponse, rien n'est affiché.
 */
function useIsStillOpen(id: string | undefined, token: string | undefined): boolean {
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    if (!id || !token) return;
    let cancelled = false;
    orderApi
      .getDraft(id, token)
      .then((draft) => {
        if (!cancelled) setOpenId(OPEN_STATUSES.includes(draft.status) ? draft.id : null);
      })
      .catch(() => !cancelled && setOpenId(null));
    return () => {
      cancelled = true;
    };
  }, [id, token]);
  return id !== undefined && openId === id;
}

/** Commande en cours, présentée avant l'habituelle et le reste de l'historique. */
export function PhoneInProgressCard() {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const open = useIsStillOpen(state.draft?.id, state.draft?.token);
  const hasPlate = hasPlateSelections(state.plate);
  if (!open || (!hasPlate && state.cart.length === 0)) return null;
  const totals = cartTotals(state.cart, catalog);

  return (
    <section className="p-card" aria-label={t('pay.retrievedBanner')}>
      <h2 style={{ fontSize: 'var(--text-18)' }}>{t('pay.retrievedBanner')}</h2>
      <p className="p-row__desc">{t('phone.inProgressHint', { code: state.draft?.code ?? '' })}</p>
      {state.cart.length > 0 ? (
        <>
          <NutritionBadge
            kcal={totals.kcal}
            proteinG={totals.proteinG}
            label={t('nutrition.totalOrder')}
          />
          <b>{formatPrice(totals.totalCents, state.language)}</b>
        </>
      ) : null}
      {hasPlate ? <p className="p-row__desc">{t('phone.plateInProgress')}</p> : null}
      <Button variant="primary" block onClick={() => navigate('/m/ticket')}>
        {t('phone.showQr')}
      </Button>
    </section>
  );
}
