import { useNavigate } from 'react-router-dom';
import { hasPlateSelections } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { EMPTY_CART } from '../../../adaptation/rules/targetedHelp.data';
import { useSectionSensing } from '../../../sensing/interaction/InteractionContext';
import { cartItemCount, cartTotals, describeLine } from '../../../domain/cart/cart';
import { dietaryIssue } from '../../../domain/catalog/dietary';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useComposer } from '../../hooks/useComposer';
import { ProductPhoto } from '../../shared/ProductPhoto';
import { RevealedAlert } from '../../shared/RevealedAlert';
import { Button } from '../../shared/Button';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { useDietaryGuard } from '../../shared/DietaryConfirmation';
import { dietarySuggestionFilter } from '../../../suggestion/dietaryFilter';
import { engineForProteinMode } from '../../../suggestion/protein';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { PlateStepChoices } from '../../shared/PlateStepChoices';
import { QtyStepper } from '../../shared/QtyStepper';
import { PhoneLayout } from '../PhoneLayout';
import { usePhoneDraft } from '../phoneHooks';

/** Composition pas à pas : une étape par écran, une colonne, bouton principal en bas. */
export function PhoneCompose() {
  const { state, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const composer = useComposer();
  const draft = usePhoneDraft();
  useStepBoundary(`compose:${composer.step}`);
  const sectionRef = useSectionSensing(`compose:${composer.step}`);
  const stepLabel = t('compose.stepOf', {
    current: composer.index + 1,
    total: composer.steps.length,
  });

  function advance() {
    if (!composer.isLast) return composer.next();
    composer.finish(() => navigate('/m/recap'));
  }

  return (
    <PhoneLayout
      nutrition={composer.step === 'toppings' ? 'toppings' : 'choice'}
      footer={
        <>
          <Button
            signal="back"
            onClick={() => (composer.index === 0 ? navigate('/m') : composer.previous())}
          >
            {t('common.back')}
          </Button>
          <Button
            variant="primary"
            grow
            disabled={composer.advanceDisabled || draft.busy}
            data-sense-condition={composer.missing ?? undefined}
            onClick={advance}
          >
            {composer.isLast ? t('compose.finish') : t('phone.next')}
          </Button>
        </>
      }
    >
      <div className="p-stepper" aria-hidden="true">
        {composer.steps.map((step, index) => (
          <span key={step} data-on={index <= composer.index} />
        ))}
      </div>
      <p className="p-sub">{stepLabel}</p>
      <h1 className="p-title">{t(`compose.title.${composer.step}`)}</h1>
      {composer.step === 'review' ? (
        <section className="p-card" aria-label={t('compose.title.review')} ref={sectionRef}>
          {composer.summary.map((line) => (
            <p key={line.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {line.label}
                <NutritionBadge kcal={line.kcal} proteinG={line.proteinG} />
              </span>
              <b>{formatPrice(line.priceCents, state.language)}</b>
            </p>
          ))}
        </section>
      ) : (
        <PlateStepChoices
          step={composer.step}
          plate={composer.plate}
          catalog={catalog}
          config={config}
          onPatch={composer.patch}
          sectionRef={sectionRef}
          forceRows
        />
      )}
      <p style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <NutritionBadge kcal={composer.totals.kcal} proteinG={composer.totals.proteinG} />
        <b style={{ fontSize: 20 }}>{formatPrice(composer.totals.totalCents, state.language)}</b>
      </p>
      {hasPlateSelections(state.plate) ? (
        <Button block disabled={draft.busy} onClick={() => void draft.save()}>
          {draft.busy ? t('phone.saving') : t('phone.finishPlateAtKiosk')}
        </Button>
      ) : null}
      <RevealedAlert message={draft.error} className="p-error" />
    </PhoneLayout>
  );
}

/** Récapitulatif court : pas de paiement ici, le client obtient un QR code à présenter à la borne. */
export function PhoneRecap() {
  useStepBoundary('recap');
  const { state, dispatch, t } = useSession();
  const catalog = useCatalog();
  const guard = useDietaryGuard(catalog);
  const navigate = useNavigate();
  const draft = usePhoneDraft();
  const totals = cartTotals(state.cart, catalog);
  const [offer] = state.proteinMode
    ? engineForProteinMode(true, catalog).suggest({
        mode: 'need-based',
        catalog,
        cart: state.cart,
        mandatoryFilters: [dietarySuggestionFilter(catalog, state.cart, state.dietaryFilters)],
      })
    : [];
  const hasPlate = hasPlateSelections(state.plate);

  return (
    <PhoneLayout
      nutrition="choice"
      footer={
        <>
          <Button signal="back" onClick={() => navigate('/m')}>
            {t('common.back')}
          </Button>
          <Button
            variant="primary"
            grow
            disabled={(!hasPlate && state.cart.length === 0) || draft.busy}
            data-sense-condition={!hasPlate && state.cart.length === 0 ? EMPTY_CART : undefined}
            onClick={() => void draft.save()}
          >
            {draft.busy ? t('phone.saving') : t('phone.generateQr')}
          </Button>
        </>
      }
    >
      <h1 className="p-title">{t('phone.recapTitle')}</h1>
      <div className="p-seg" role="group" aria-label={t('mode.question')}>
        {(['dine-in', 'takeaway'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={state.mode === mode}
            onClick={() => dispatch({ type: 'setMode', mode })}
          >
            {mode === 'dine-in' ? t('mode.dineIn') : t('mode.takeaway')}
          </button>
        ))}
      </div>
      {state.cart.length === 0 && !hasPlate ? (
        <section className="p-card">
          <p role="status">{t('phone.emptyCart')}</p>
          <Button block onClick={() => navigate('/m/menu')}>
            {t('phone.menu')}
          </Button>
        </section>
      ) : null}
      {hasPlate ? (
        <Button block onClick={() => navigate('/m/compose')}>
          {t('phone.continuePlate')}
        </Button>
      ) : null}
      {state.cart.map((line) => {
        const label = describeLine(line, catalog);
        const lineTotals = cartTotals([line], catalog);
        return (
          <section key={line.id} className="p-row" aria-label={label.title}>
            <ProductPhoto productId={line.productId} size={48} />
            <span className="p-row__text">
              <span className="p-row__name">{label.title}</span>
              {label.details ? <span className="p-row__desc">{label.details}</span> : null}
              <NutritionBadge kcal={lineTotals.kcal} proteinG={lineTotals.proteinG} />
              <DietaryNotice issue={dietaryIssue(line, catalog.byId, state.dietaryFilters)} />
              <b>{formatPrice(lineTotals.totalCents, state.language)}</b>
            </span>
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
      <p
        style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 800 }}
      >
        <span>
          {t('cart.total')} · {cartItemCount(state.cart)}
        </span>
        <span>{formatPrice(totals.totalCents, state.language)}</span>
      </p>
      <NutritionBadge
        kcal={totals.kcal}
        proteinG={totals.proteinG}
        label={t('nutrition.totalOrder')}
      />
      {offer?.kind === 'protein' ? (
        <section className="p-card" aria-label={t('pay.needTitle')}>
          <h2>{t('pay.needTitle')}</h2>
          {offer.products.map((product) => (
            <Button
              key={product.id}
              block
              onClick={() =>
                dispatch({
                  type: 'addOption',
                  lineId: offer.targetLineId,
                  productId: product.id,
                })
              }
            >
              {product.name} <NutritionBadge kcal={product.kcal} proteinG={product.proteinG} />
            </Button>
          ))}
        </section>
      ) : null}
      <p className="p-sub">{t('phone.payAtKiosk')}</p>
      <RevealedAlert message={draft.error} className="p-error" />
    </PhoneLayout>
  );
}
