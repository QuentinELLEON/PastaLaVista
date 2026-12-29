import { dietaryOrigin } from '../../shared/DietaryControls';
import { Receipt } from '../../shared/Receipt';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { PaymentMethod } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { EMPTY_CART } from '../../../adaptation/rules/targetedHelp.data';
import { canEditPlate, cartTotals, describeLine, isLineAvailable } from '../../../domain/cart/cart';
import { dietaryIssue } from '../../../domain/catalog/dietary';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { offerStep } from '../../../suggestion/offer';
import { useSuggestions } from '../../hooks/useSuggestions';
import { useOrderTotals } from '../../hooks/useOrderTotals';
import { DuoOfferCard } from '../DuoOfferCard';
import { EmptyPayCart, RestartOrder } from '../PayStates';
import { RevealedAlert } from '../../shared/RevealedAlert';
import { SuggestionOffer, isStepSuggestion } from '../../shared/SuggestionOffer';
import { ProductPhoto } from '../../shared/ProductPhoto';
import { Button } from '../../shared/Button';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { useDietaryGuard } from '../../shared/DietaryConfirmation';
import { Icon } from '../../shared/Icon';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { QtyStepper } from '../../shared/QtyStepper';
import { InProgressBanner } from '../InProgressOrder';
import { KioskLayout } from '../KioskLayout';
import { KIOSK_PATHS } from '../kioskPaths';
import { readReturnState, returnStateFrom } from '../navigationState';
import { CartDock } from '../KioskParts';
import { useCheckout } from '../kioskHooks';

const METHODS: Array<{
  id: PaymentMethod;
  labelKey: 'pay.card' | 'pay.mobile' | 'pay.cash';
  icon: 'card' | 'phone' | 'cash';
}> = [
  { id: 'card', labelKey: 'pay.card', icon: 'card' },
  { id: 'mobile', labelKey: 'pay.mobile', icon: 'phone' },
  { id: 'cash', labelKey: 'pay.cash', icon: 'cash' },
];

/**
 * Récapitulatif et paiement. Une seule structure, plusieurs contenus :
 * standard (choix libre), habitué (carte enregistrée, une suggestion), guidé (où payer, kcal, besoin).
 */
export function PayScreen() {
  useStepBoundary('pay');
  const { state, dispatch, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const guard = useDietaryGuard(catalog);
  const navigate = useNavigate();
  const location = useLocation();
  const origin = readReturnState(location.state);
  const checkout = useCheckout();
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [useOtherMethod, setUseOtherMethod] = useState(false);

  const { offerId, totals } = useOrderTotals();
  const savedCard = state.customer?.savedCard ?? null;
  const savedMode =
    config.dialogue.defaultPayment === 'saved-card' && savedCard !== null && !useOtherMethod;
  const express = config.dialogue.journey === 'express';
  const duo = offerStep({
    offerId: config.content.groupOffer,
    state: state.duoOffer,
    visit: dietaryOrigin(location) ?? location.key,
    singleSuggestion: express,
    suggestionUsed: state.expressSuggestionUsed,
    catalog,
    cart: state.cart,
    filters: state.dietaryFilters,
  });
  // L'offre duo encore à proposer passe par le moteur, qui la fait passer avant tout le reste
  const duoProposed = duo.view.status === 'proposed';
  const [offer] = useSuggestions('checkout', {
    mode: state.proteinMode ? 'need-based' : express ? 'single' : config.content.upsell,
    groupOffer: duoProposed ? config.content.groupOffer : null,
    stepClosed:
      (duo.replacesSuggestion && !duoProposed) || (express && state.expressSuggestionUsed),
  });
  // Le récapitulatif prend le relais des compléments proposés au menu
  useEffect(() => dispatch({ type: 'closeAfterAdd' }), [dispatch]);
  const retrieved = config.content.showRetrievedBanner && state.retrievedFromPhone && state.draft;
  const hasUnavailable = state.cart.some((line) => !isLineAvailable(line, catalog));
  // Rien à payer : ni suggestion ni moyen de paiement, seulement le chemin du retour
  const emptyCart = state.cart.length === 0 && !state.resumingPhonePlate;

  const instructions = {
    card: t('pay.terminalActive'),
    mobile: t('pay.terminalMobile'),
    cash: t('pay.terminalCash'),
  };
  const paymentHint = savedMode ? t('pay.terminalSaved') : instructions[method];
  const useReader = !savedMode && method !== 'cash';
  const dock = (
    <CartDock
      variant="checkout"
      title={t('pay.totalDue')}
      totalLabel={t('pay.totalDue')}
      totalValue={formatPrice(totals.totalCents, state.language)}
    >
      <Button
        signal="back"
        onClick={() =>
          origin ? navigate(origin.from, { state: origin.fromState }) : navigate(KIOSK_PATHS.menu)
        }
      >
        {t('common.back')}
      </Button>
      <Button
        variant="primary"
        aria-busy={checkout.busy}
        style={{ width: 340 }}
        disabled={
          state.cart.length === 0 || checkout.busy || state.resumingPhonePlate || hasUnavailable
        }
        data-sense-condition={state.cart.length === 0 ? EMPTY_CART : undefined}
        onClick={() =>
          guard(
            state.cart,
            () => void checkout.pay(savedMode ? 'card' : method, savedMode, offerId),
            true,
          )
        }
      >
        {checkout.busy ? t('pay.processing') : t('pay.confirm')}
      </Button>
    </CartDock>
  );

  return (
    <KioskLayout
      step="pay"
      nutrition="choice"
      dock={dock}
      terminalMessage={
        emptyCart || hasUnavailable || state.resumingPhonePlate ? undefined : paymentHint
      }
      variant="wide"
      automaticHelpEnabled={!checkout.busy}
      inactivityPaused={checkout.busy}
    >
      {retrieved && state.draft ? (
        <InProgressBanner draft={state.draft} />
      ) : (
        <h1 className="k-title">{t('pay.title')}</h1>
      )}
      {retrieved ? <p className="k-subtitle">{t('diet.retrieved')}</p> : null}

      {state.resumingPhonePlate ? (
        <Button onClick={() => navigate(KIOSK_PATHS.compose, { state: returnStateFrom(location) })}>
          {t('phone.continuePlate')}
        </Button>
      ) : null}

      {config.dialogue.journey === 'guided' ? (
        <div className="k-grid" role="group" aria-label={t('mode.question')}>
          {(['dine-in', 'takeaway'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className="k-choice"
              style={{ height: 110, flexDirection: 'row', fontSize: 'var(--text-34)' }}
              aria-pressed={state.mode === mode}
              onClick={() => dispatch({ type: 'setMode', mode })}
            >
              <Icon name={mode === 'dine-in' ? 'plate' : 'bag'} size={52} />
              {mode === 'dine-in' ? t('mode.dineIn') : t('mode.takeaway')}
            </button>
          ))}
        </div>
      ) : null}

      {emptyCart ? <EmptyPayCart /> : null}

      {!emptyCart ? (
        <Receipt>
          <div className="k-stack receipt-lines" role="list">
            {state.cart.map((line) => {
              const label = describeLine(line, catalog);
              const lineTotals = cartTotals([line], catalog);
              const available = isLineAvailable(line, catalog);
              return (
                <section key={line.id} role="listitem" className="card">
                  <ProductPhoto productId={line.productId} size={84} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <h2 style={{ fontSize: 'var(--text-28)', fontWeight: 800 }}>{label.title}</h2>
                    {label.details ? (
                      <p style={{ fontSize: 'var(--text-22)', color: 'var(--muted)' }}>
                        {label.details}
                      </p>
                    ) : null}
                    {available ? (
                      <b style={{ fontSize: 'var(--text-26)' }}>
                        {formatPrice(lineTotals.totalCents, state.language)}
                      </b>
                    ) : (
                      <p className="k-status" role="status">
                        {t('pay.unavailableLine')}
                      </p>
                    )}
                    {available ? (
                      <NutritionBadge kcal={lineTotals.kcal} proteinG={lineTotals.proteinG} />
                    ) : null}
                    <DietaryNotice issue={dietaryIssue(line, catalog.byId, state.dietaryFilters)} />
                    {canEditPlate(line, catalog) && !state.resumingPhonePlate ? (
                      <Button
                        style={{ alignSelf: 'flex-start', minHeight: 72 }}
                        disabled={checkout.busy}
                        aria-label={t('pay.editLineLabel', { name: label.title })}
                        onClick={() => {
                          dispatch({ type: 'editLine', lineId: line.id, catalog });
                          navigate(KIOSK_PATHS.compose, { state: returnStateFrom(location) });
                        }}
                      >
                        {t('pay.editLine')}
                      </Button>
                    ) : null}
                  </div>
                  <QtyStepper
                    value={line.quantity}
                    onChange={(next) => {
                      const apply = () =>
                        dispatch({ type: 'setLineQuantity', lineId: line.id, quantity: next });
                      if (next > line.quantity) guard([line], apply);
                      else apply();
                    }}
                    decreaseLabel={t('cart.remove')}
                    increaseLabel={t('cart.add')}
                  />
                </section>
              );
            })}
          </div>
        </Receipt>
      ) : null}
      <NutritionBadge
        kcal={totals.kcal}
        proteinG={totals.proteinG}
        label={t('nutrition.totalOrder')}
      />

      {!emptyCart && duo.view.status !== 'hidden' && (!duoProposed || offer?.kind === 'offer') ? (
        <DuoOfferCard
          view={duo.view}
          discountCents={totals.discountCents ?? 0}
          visit={dietaryOrigin(location) ?? location.key}
        />
      ) : null}

      {!emptyCart && isStepSuggestion(offer) ? (
        <SuggestionOffer
          suggestion={offer}
          variant="kiosk"
          onPicked={() => {
            if (express) dispatch({ type: 'consumeExpressSuggestion' });
          }}
        />
      ) : null}

      {emptyCart ? null : savedMode && savedCard ? (
        <section className="k-stack" aria-label={t('pay.method')} data-help-keep>
          <button
            type="button"
            className="card k-pay"
            style={{
              height: 140,
              flexDirection: 'row',
              justifyContent: 'flex-start',
              padding: '0 24px',
              gap: 22,
            }}
            aria-pressed="true"
          >
            <Icon name="card" size={64} />
            <span style={{ flex: 1, textAlign: 'left' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-32)' }}>
                {t('pay.savedCard', { last4: savedCard.last4 })}
              </span>
              <span style={{ fontSize: 'var(--text-24)', color: 'var(--muted)', fontWeight: 700 }}>
                {t('pay.savedCardHint')}
              </span>
            </span>
            <Icon name="check" size={52} strokeWidth={5} />
          </button>
          <Button onClick={() => setUseOtherMethod(true)}>{t('pay.otherMethod')}</Button>
        </section>
      ) : (
        <section className="k-stack" aria-label={t('pay.method')} data-help-keep>
          <h2 className="k-title" style={{ fontSize: 'var(--text-30)' }}>
            {t('pay.method')}
          </h2>
          <div
            className="k-grid"
            style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}
          >
            {METHODS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="k-pay"
                aria-pressed={method === option.id}
                onClick={() => setMethod(option.id)}
              >
                <Icon name={option.icon} size={64} />
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        </section>
      )}

      {!emptyCart && config.content.showWherePayGuide ? (
        <section
          className="card k-where"
          aria-label={useReader ? t('pay.whereTitle') : paymentHint}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {useReader ? (
              <span style={{ color: 'var(--green)' }}>
                <Icon name="arrowDown" size={76} strokeWidth={3.5} />
              </span>
            ) : null}
            <h2 style={{ flex: 1, fontSize: 'var(--text-32)', lineHeight: 1.12, fontWeight: 800 }}>
              {useReader ? t('pay.whereTitle') : paymentHint}
            </h2>
          </div>
          {[
            t('pay.where1'),
            ...(useReader ? [method === 'mobile' ? paymentHint : t('pay.where2')] : []),
            t('pay.where3'),
          ].map((instruction, index) => (
            <div key={instruction} className="k-where__step">
              <i>{index + 1}</i>
              {instruction}
            </div>
          ))}
        </section>
      ) : null}

      <RevealedAlert message={checkout.error} className="k-pay-error" />
      <RestartOrder />

      {retrieved ? (
        <Button
          onClick={() => navigate(KIOSK_PATHS.menu)}
          style={{ height: 72, fontSize: 'var(--text-24)' }}
        >
          {t('pay.addMore')}
        </Button>
      ) : null}

      {config.dialogue.codeEntryFallback && !express ? (
        <Button
          onClick={() => navigate('/kiosk/retrieve')}
          style={{ height: 72, fontSize: 'var(--text-24)' }}
        >
          {t('pay.otherOrder')}
        </Button>
      ) : null}
    </KioskLayout>
  );
}
