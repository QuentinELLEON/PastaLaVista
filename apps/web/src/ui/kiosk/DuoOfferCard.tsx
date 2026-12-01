import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { OFFERS } from '@pastalavista/shared';
import { formatPrice } from '../../shared/format';
import { useSession } from '../../state/SessionProvider';
import type { OfferView } from '../../suggestion/offer';
import { Button } from '../shared/Button';
import { useHelpTutorial } from './help/HelpTutorialProvider';
import { KIOSK_PATHS } from './kioskPaths';
import './duo-offer.css';

const [MAIN_SLOT, DRINK_SLOT] = OFFERS.duo.slots;

interface Props {
  view: Exclude<OfferView, { status: 'hidden' }>;
  discountCents: number;
  visit: string;
}

/** Offre à plusieurs : formulation neutre, rien ne change sans l'accord du client. */
export function DuoOfferCard({ view, discountCents, visit }: Props) {
  const { state, dispatch, t } = useSession();
  const { tutorial } = useHelpTutorial();
  const navigate = useNavigate();
  const percent = OFFERS.duo.discountPercent;
  const title = t('duo.title', { percent });
  const answer = (value: 'accepted' | 'declined') =>
    dispatch({ type: 'answerDuoOffer', answer: value });

  const missingItems = (missing: Extract<OfferView, { status: 'incomplete' }>['missing']) =>
    [
      missing.main > 0 ? t('duo.missingMains', { count: missing.main }) : null,
      missing.drink > 0 ? t('duo.missingDrinks', { count: missing.drink }) : null,
    ]
      .filter(Boolean)
      .join(', ');

  // Un aperçu montré par l'aide « ? » ne compte pas comme une présentation au client
  useEffect(() => {
    if (!tutorial) dispatch({ type: 'seeDuoOffer', visit });
  }, [dispatch, tutorial, visit]);

  return (
    <section className="card k-stack k-offer" aria-label={title}>
      <h2>{title}</h2>
      <p role="status">
        {view.status === 'proposed'
          ? t('duo.description', {
              mains: MAIN_SLOT?.quantity ?? 0,
              drinks: DRINK_SLOT?.quantity ?? 0,
              percent,
            })
          : view.status === 'incomplete'
            ? t('duo.missing', { items: missingItems(view.missing) })
            : t('duo.applied', { amount: formatPrice(discountCents, state.language) })}
      </p>
      {view.status === 'incomplete' && view.hasExcludedLine ? <p>{t('duo.excluded')}</p> : null}
      <div className="k-offer__actions">
        {view.status === 'proposed' ? (
          <>
            <Button variant="success" onClick={() => answer('accepted')}>
              {t('duo.accept')}
            </Button>
            <Button onClick={() => answer('declined')}>{t('duo.decline')}</Button>
          </>
        ) : (
          <>
            {view.status === 'incomplete' ? (
              <Button variant="success" onClick={() => navigate(KIOSK_PATHS.menu)}>
                {t('duo.complete')}
              </Button>
            ) : null}
            <Button onClick={() => answer('declined')}>{t('duo.withdraw')}</Button>
          </>
        )}
      </div>
    </section>
  );
}
