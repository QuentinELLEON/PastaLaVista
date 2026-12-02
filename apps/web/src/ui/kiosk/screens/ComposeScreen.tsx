import { useLocation, useNavigate } from 'react-router-dom';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { useSectionSensing } from '../../../sensing/interaction/InteractionContext';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useComposer } from '../../hooks/useComposer';
import { Button } from '../../shared/Button';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { PlateStepChoices } from '../../shared/PlateStepChoices';
import { KioskLayout } from '../KioskLayout';
import { CartDock, CategoryRail } from '../KioskParts';
import { KIOSK_PATHS } from '../kioskPaths';
import { readReturnState } from '../navigationState';

/**
 * Composition de l'assiette sur la borne : tuiles en IHM standard, lignes larges avec kcal,
 * protéines et quantités en mode guidé. Même écran, même ossature, même état.
 */
export function ComposeScreen() {
  const { state, dispatch, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const origin = readReturnState(useLocation().state);
  const composer = useComposer();
  useStepBoundary(`compose:${composer.step}`);
  const sectionRef = useSectionSensing(`compose:${composer.step}`);
  const editing = state.editingLineId !== null;

  function returnToPay() {
    navigate(KIOSK_PATHS.pay, {
      state: origin?.from === KIOSK_PATHS.pay ? origin.fromState : origin,
    });
  }

  function cancelEdit() {
    dispatch({ type: 'resetPlate' });
    returnToPay();
  }

  const entries = composer.steps.map((step, index) => ({
    id: step,
    label: t(`compose.step.${step}`),
    number: index + 1,
    done: index < composer.index,
  }));

  function advance() {
    if (!composer.isLast) {
      composer.next();
      return;
    }
    // Parcours guidé ou express : on enchaîne vers la vérification de la commande et le paiement
    composer.finish(() => {
      if (editing || state.resumingPhonePlate) returnToPay();
      else navigate(config.dialogue.journey === 'free' ? '/kiosk/menu' : '/kiosk/pay');
    });
  }

  function back() {
    if (composer.index > 0) composer.previous();
    else if (editing) cancelEdit();
    else navigate(KIOSK_PATHS.menu);
  }

  const lines = composer.summary.map((line) => ({
    id: line.id,
    label: line.label,
    priceLabel: formatPrice(line.priceCents, state.language),
    nutrition: <NutritionBadge kcal={line.kcal} proteinG={line.proteinG} />,
  }));
  const stepProgress = t('compose.stepOf', {
    current: composer.index + 1,
    total: composer.steps.length,
  });

  return (
    <KioskLayout
      step="choose"
      nutrition={composer.step === 'toppings' ? 'toppings' : 'choice'}
      rail={
        <CategoryRail
          entries={entries}
          activeId={composer.step}
          ariaLabel={stepProgress}
          onSelect={(id) => composer.goTo(id as typeof composer.step)}
        />
      }
      dock={
        <CartDock
          variant="cart"
          title={t('cart.plate')}
          subtitle={
            <>
              <span style={{ fontSize: 24, color: 'var(--muted)' }}>{stepProgress}</span>
              <NutritionBadge kcal={composer.totals.kcal} proteinG={composer.totals.proteinG} />
            </>
          }
          lines={lines}
          totalLabel={t('cart.plateTotal')}
          totalValue={formatPrice(composer.totals.totalCents, state.language)}
        >
          <Button signal="back" onClick={back}>
            {t('common.back')}
          </Button>
          <Button
            variant="primary"
            className="k-dock__cta"
            disabled={composer.advanceDisabled}
            data-sense-condition={composer.missing ?? undefined}
            onClick={advance}
          >
            {composer.isLast
              ? t(editing ? 'compose.saveChanges' : 'compose.finish')
              : t('compose.next')}
          </Button>
        </CartDock>
      }
    >
      <div>
        <h1
          className="k-title"
          style={config.presentation.density === 'comfortable' ? { fontSize: 40 } : undefined}
        >
          {t(`compose.title.${composer.step}`)}
        </h1>
        {config.content.showDescriptions &&
        composer.step !== 'review' &&
        composer.step !== 'pasta' &&
        composer.step !== 'sauce' ? (
          <p className="k-subtitle">{t('compose.multi')}</p>
        ) : null}
      </div>
      {composer.unavailable.length > 0 ? (
        <section className="card k-stack" style={{ padding: 24 }}>
          <p className="k-status" role="alert">
            {t('compose.unavailable', { products: composer.unavailable.join(', ') })}
          </p>
          <Button onClick={composer.removeUnavailable}>{t('compose.removeUnavailable')}</Button>
        </section>
      ) : null}
      {editing ? <Button onClick={cancelEdit}>{t('compose.cancelChanges')}</Button> : null}
      {composer.step === 'review' ? (
        <section
          className="card k-review"
          style={{ padding: '6px 24px' }}
          aria-label={t('compose.title.review')}
        >
          {lines.map((line) => (
            <div key={line.id} className="k-dock__line">
              <span>
                {line.label}
                {line.nutrition}
              </span>
              <b>{line.priceLabel}</b>
            </div>
          ))}
        </section>
      ) : (
        <div className="k-section" ref={sectionRef}>
          <PlateStepChoices
            step={composer.step}
            plate={composer.plate}
            catalog={catalog}
            config={config}
            onPatch={composer.patch}
          />
        </div>
      )}
    </KioskLayout>
  );
}
