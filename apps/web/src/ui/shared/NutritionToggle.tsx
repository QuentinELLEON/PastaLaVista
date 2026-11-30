import { createContext, useContext } from 'react';
import { useNutritionFacet, useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { useSession } from '../../state/SessionProvider';

/** Les garnitures gardent leur valeur de départ tant que le client n'a rien choisi. */
export const NutritionDefault = createContext(false);

export function useNutritionVisible(): boolean {
  const { state } = useSession();
  const facet = useNutritionFacet();
  const config = useUiConfig();
  const screenDefault = useContext(NutritionDefault);
  if (facet?.source === 'explicit') return facet.value !== 'hidden';
  if (state.proteinMode) return true;
  return state.nutritionChoice ?? (config.content.showNutrition || screenDefault);
}

export function NutritionToggle() {
  const { state, dispatch, t } = useSession();
  const visible = useNutritionVisible();
  return (
    <div className="nutrition-modes">
      <button
        type="button"
        role="switch"
        aria-checked={visible}
        className="nutrition-toggle"
        onClick={() => dispatch({ type: 'setNutritionChoice', enabled: !visible })}
      >
        <span className="nutrition-toggle__track" aria-hidden="true" />
        {t('nutrition.toggle')}
      </button>
      <button
        type="button"
        aria-pressed={state.proteinMode}
        className="nutrition-toggle"
        onClick={() => dispatch({ type: 'setProteinMode', enabled: !state.proteinMode })}
      >
        {state.proteinMode ? <span aria-hidden="true">✓</span> : null}
        {t('nutrition.proteinMode')}
      </button>
    </div>
  );
}
