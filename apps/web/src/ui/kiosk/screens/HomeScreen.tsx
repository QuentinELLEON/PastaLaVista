import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { describeLine } from '../../../domain/cart/cart';
import { cartTotals } from '../../../domain/cart/cart';
import { QUERY_PARAMS } from '../../../shared/constants';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { ProductPhoto } from '../../shared/ProductPhoto';
import { Button } from '../../shared/Button';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { dietaryIssue } from '../../../domain/catalog/dietary';
import { Icon } from '../../shared/Icon';
import { Garnish, PennePanel } from '../../shared/KitchenArt';
import { PinoAssistant } from '../../shared/PinoAssistant';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { CameraPresenceControl } from '../CameraPresence';
import { InProgressCard, useInProgressOrder } from '../InProgressOrder';
import { KioskLayout } from '../KioskLayout';
import { KioskLoginPanel } from '../KioskLoginPanel';
import { useKioskLogin } from '../kioskHooks';
import { KIOSK_PATHS } from '../kioskPaths';
import { LanguageFlags } from '../LanguageFlags';
import { returnStateFrom } from '../navigationState';

/**
 * Premier écran de chaque commande : écran d'attente, langues en drapeaux, puis sur place ou à
 * emporter (comme les bornes étudiées, sans écran de langue imposé). Même ossature pour tous :
 * le bloc du haut devient « Votre habituelle » pour un habitué (RU1).
 */
export function HomeScreen() {
  useStepBoundary('home');
  const { state, dispatch, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const location = useLocation();
  const { addUsualOrder, startPlateFrom } = useCartActions();
  // Ticket du téléphone scanné : la commande préparée est reprise directement
  const hasTicket = new URLSearchParams(location.search).has(QUERY_PARAMS.token);
  const login = useKioskLogin(!state.customer && !hasTicket);
  const usual = state.customer?.usualOrder;
  const inProgress = useInProgressOrder();
  const showUsual = config.content.showUsualFirst && usual;

  function chooseMode(mode: 'dine-in' | 'takeaway') {
    dispatch({ type: 'setMode', mode });
    // Après le choix d'une langue non française, la borne présente le concept (règle RU3)
    navigate(config.content.conceptIntro ? KIOSK_PATHS.concept : KIOSK_PATHS.menu);
  }

  if (hasTicket) {
    return <Navigate to={KIOSK_PATHS.retrieve + location.search} replace />;
  }

  const usualLine = usual?.lines[0];
  const usualLabel = usualLine ? describeLine(usualLine, catalog) : null;
  const usualTotal = usual ? cartTotals(usual.lines, catalog) : null;

  return (
    <KioskLayout variant="bare" nutrition={inProgress || showUsual ? 'choice' : undefined}>
      {inProgress ? (
        <section className="k-hero k-hero--usual">
          {state.customer ? (
            <h1>{t('home.hello', { name: state.customer.displayName.split(' ')[0] ?? '' })}</h1>
          ) : null}
          <InProgressCard />
        </section>
      ) : showUsual && usualLine && usualLabel && usualTotal ? (
        <section className="k-hero k-hero--usual" aria-label={t('home.usual')}>
          <h1>{t('home.hello', { name: state.customer?.displayName.split(' ')[0] ?? '' })}</h1>
          <div className="k-usual">
            <h2>{t('home.usual')}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <ProductPhoto productId={usualLine.productId} size={110} />
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 'var(--text-32)', fontWeight: 800 }}>{usualLabel.title}</p>
                <p style={{ fontSize: 'var(--text-24)', color: 'var(--muted)' }}>
                  {usualLabel.details}
                </p>
                <DietaryNotice
                  issue={dietaryIssue(usualLine, catalog.byId, state.dietaryFilters)}
                />
                <NutritionBadge kcal={usualTotal.kcal} proteinG={usualTotal.proteinG} />
              </div>
              <b style={{ fontSize: 'var(--title-36)' }}>
                {formatPrice(usualTotal.totalCents, state.language)}
              </b>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <Button
                variant="primary"
                grow
                onClick={() => {
                  addUsualOrder(() =>
                    navigate(KIOSK_PATHS.pay, { state: returnStateFrom(location) }),
                  );
                }}
              >
                {t('home.usualOneTouch')}
              </Button>
              <Button
                onClick={() => {
                  startPlateFrom(usualLine);
                  navigate('/kiosk/compose');
                }}
              >
                {t('home.modify')}
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <section className="k-hero" aria-label={t('app.name')}>
          <ProductPhoto productId="comp-classique" variant="hero" size={290} />
          <h1 className="pre-line">{t('home.tagline')}</h1>
          <PinoAssistant pose="welcome" />
        </section>
      )}

      <section className="k-home" aria-label={t('mode.question')}>
        <h2 className="k-title" style={{ fontSize: 'var(--title-36)' }}>
          {t('mode.question')}
        </h2>
        <div className="k-grid" style={{ gap: 20 }}>
          <button
            type="button"
            className="k-choice"
            aria-pressed={state.mode === 'dine-in' && state.cart.length > 0}
            onClick={() => chooseMode('dine-in')}
          >
            {t('mode.dineIn')}
          </button>
          <button
            type="button"
            className="k-choice"
            aria-pressed={state.mode === 'takeaway' && state.cart.length > 0}
            onClick={() => chooseMode('takeaway')}
          >
            {t('mode.takeaway')}
          </button>
        </div>
        <div className="home-extras">
          <LanguageFlags />
          <Garnish />
        </div>
        {state.kioskLogin || (showUsual && state.customer?.recentOrders.length) ? (
          <Button block onClick={() => navigate(KIOSK_PATHS.favorites)}>
            <Icon name="star" size={40} />
            {t('favorites.title')}
          </Button>
        ) : null}
        {/* Commande déjà reprise : un second bouton « Terminer » prêterait à confusion */}
        {config.dialogue.codeEntryFallback && !inProgress ? (
          <PennePanel onClick={() => navigate('/kiosk/retrieve')}>{t('home.retrieve')}</PennePanel>
        ) : null}
        <CameraPresenceControl />
        {state.customer ? null : (
          <div className="k-bottom-row">
            <KioskLoginPanel login={login} />
          </div>
        )}
      </section>
    </KioskLayout>
  );
}
