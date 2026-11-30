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
  if (facet?.source === 'explicit') return facet.value === 'detailed';
  return state.nutritionChoice ?? (config.content.showNutrition || screenDefault);
}

export function NutritionToggle() {
  const { dispatch, t } = useSession();
  const visible = useNutritionVisible();
  return (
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
  );
}
