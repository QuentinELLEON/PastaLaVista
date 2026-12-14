import { useLocation, useNavigate } from 'react-router-dom';
import { describeLine } from '../../domain/cart/cart';
import type { DraftRef } from '../../domain/session/session';
import { formatPrice, formatTime } from '../../shared/format';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { useOrderTotals } from '../hooks/useOrderTotals';
import { Button } from '../shared/Button';
import { NutritionBadge } from '../shared/NutritionBadge';
import { ProductPhoto } from '../shared/ProductPhoto';
import { KIOSK_PATHS } from './kioskPaths';
import { returnStateFrom } from './navigationState';

/** Commande commencée sur le téléphone, reprise sur cette borne et pas encore payée. */
export function useInProgressOrder(): DraftRef | null {
  const { state } = useSession();
  const pending =
    state.retrievedFromPhone && !state.order && (state.cart.length > 0 || state.resumingPhonePlate);
  return pending ? state.draft : null;
}

/** En-tête de l'écran de reprise : ce que c'est, d'où elle vient, et qu'elle n'est pas payée. */
export function InProgressBanner({ draft }: { draft: DraftRef }) {
  const { state, t } = useSession();
  return (
    <section className="banner-success" aria-label={t('pay.retrievedBanner')}>
      <ProductPhoto productId={state.cart[0]?.productId ?? ''} size={92} />
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: 'var(--title-40)', lineHeight: 1.08, color: 'var(--green)' }}>
          {t('pay.retrievedBanner')}
        </h1>
        <p style={{ fontSize: 'var(--text-26)' }}>
          {t('pay.retrievedSub', { time: formatTime(draft.createdAt, state.language) })}{' '}
          <b className="k-order-code">{draft.code}</b>
        </p>
      </div>
    </section>
  );
}

/** Rappel placé AVANT tout historique : terminer la commande en cours passe en premier. */
export function InProgressCard() {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const location = useLocation();
  const { totals } = useOrderTotals();
  const titles = state.cart.map((line) => describeLine(line, catalog).title);
  if (state.resumingPhonePlate) titles.push(t('phone.plateInProgress'));

  return (
    <section className="card k-in-progress" aria-labelledby="in-progress-title">
      <h2 id="in-progress-title">{t('pay.retrievedBanner')}</h2>
      <p>{titles.join(' · ')}</p>
      <NutritionBadge
        kcal={totals.kcal}
        proteinG={totals.proteinG}
        label={t('nutrition.totalOrder')}
      />
      <b>{formatPrice(totals.totalCents, state.language)}</b>
      <Button
        variant="primary"
        block
        onClick={() =>
          navigate(state.resumingPhonePlate ? KIOSK_PATHS.compose : KIOSK_PATHS.pay, {
            state: returnStateFrom(location),
          })
        }
      >
        {t('inProgress.finish')}
      </Button>
    </section>
  );
}
