import { useCallback } from 'react';
import { useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import type { DisabledCondition } from '../../adaptation/rules/targetedHelp.data';
import {
  PLATE_STEPS,
  isPlateComplete,
  plateToLine,
  plateTotals,
  removeUnavailablePlateProducts,
  summarizePlate,
  unavailablePlateProducts,
  type ComposeStep,
  type PlateDraft,
} from '../../domain/cart/plate';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { newLineId } from './useCartActions';
import { useDietaryGuard } from '../shared/DietaryConfirmation';
import { useAffinityStepBoundary } from './AffinityObservation';

/**
 * Composition pas à pas, commune à la borne et au smartphone. L'état de l'assiette vit dans la session :
 * il survit à un changement de profil ou de disposition. Le parcours guidé ajoute une étape de vérification.
 */
export function useComposer() {
  const { state, dispatch } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const guard = useDietaryGuard(catalog);

  const steps: ComposeStep[] =
    config.dialogue.confirmEachStep || (state.resumingPhonePlate && state.plateStep === 'review')
      ? [...PLATE_STEPS, 'review']
      : [...PLATE_STEPS];
  // Si le profil change pendant la composition, l'étape courante reste valide (repli sur la dernière étape)
  const step: ComposeStep = steps.includes(state.plateStep)
    ? state.plateStep
    : (steps[steps.length - 1] ?? 'pasta');
  useAffinityStepBoundary(step);
  const index = steps.indexOf(step);
  const isLast = index === steps.length - 1;
  const unavailable = unavailablePlateProducts(state.plate, catalog);

  const canProceed =
    step === 'pasta'
      ? state.plate.pastaId !== null
      : step === 'sauce'
        ? state.plate.sauceId !== null
        : true;
  const canFinish = isPlateComplete(state.plate) && unavailable.length === 0;
  const advanceDisabled = isLast ? !canFinish : !canProceed;
  // Ce qui manque pour avancer, à expliquer si le client insiste sur le bouton inactif
  const missing: DisabledCondition | null =
    !advanceDisabled || unavailable.length > 0
      ? null
      : state.plate.pastaId === null
        ? 'choose-pasta'
        : 'choose-sauce';

  const goTo = useCallback(
    (next: ComposeStep) => dispatch({ type: 'setPlateStep', step: next }),
    [dispatch],
  );
  const patch = useCallback(
    (change: Partial<PlateDraft>) => dispatch({ type: 'patchPlate', patch: change }),
    [dispatch],
  );
  function finish(onAdded: () => void) {
    const line = plateToLine(state.plate, newLineId());
    if (line)
      guard([line], () => {
        dispatch({ type: 'finishPlate', lineId: line.id, catalog });
        // Une assiette modifiée n'est pas un nouvel ajout : rien à compléter
        if (!state.editingLineId)
          dispatch({ type: 'showAfterAdd', lineId: line.id, productId: line.productId });
        onAdded();
      });
  }

  return {
    plate: state.plate,
    steps,
    step,
    index,
    isLast,
    canProceed,
    canFinish,
    advanceDisabled,
    missing,
    totals: plateTotals(state.plate, catalog),
    summary: summarizePlate(state.plate, catalog),
    unavailable,
    removeUnavailable: () => patch(removeUnavailablePlateProducts(state.plate, catalog)),
    goTo,
    patch,
    finish,
    next: () => {
      const target = steps[index + 1];
      if (target) goTo(target);
    },
    previous: () => {
      const target = steps[index - 1];
      if (target) goTo(target);
    },
  };
}
