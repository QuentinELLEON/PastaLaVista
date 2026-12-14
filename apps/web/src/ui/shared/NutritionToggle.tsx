import { createContext, useContext, useRef } from 'react';
import { useNutritionFacet, useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { useSession } from '../../state/SessionProvider';
import { requestedSettings } from '../../domain/session/displaySettings';

/**
 * Les garnitures montrent les kcal par défaut, mais seulement à un client à qui les commandes
 * nutrition sont proposées : c'est là que les quantités changent le total (L32).
 */
export const NutritionDefault = createContext(false);

export function useNutritionVisible(): boolean {
  const { state } = useSession();
  const facet = useNutritionFacet();
  const config = useUiConfig();
  const screenDefault = useContext(NutritionDefault);
  if (facet?.source === 'explicit') return facet.value !== 'hidden';
  if (state.proteinMode) return true;
  return (
    requestedSettings(state.display).showNutrition ??
    (config.content.showNutrition || (screenDefault && config.content.nutritionControls))
  );
}

/**
 * Commandes nutrition en tête des écrans de choix : absentes de l'IHM standard, elles apparaissent
 * quand une règle les propose (L32), avec la raison et de quoi les masquer. L'aide « ? » garde
 * toujours l'interrupteur, pour tout client.
 */
export function NutritionControls() {
  const { dispatch, t } = useSession();
  const config = useUiConfig();
  const facet = useNutritionFacet();
  const shown = config.content.nutritionControls;
  // Présentes dès l'arrivée sur l'écran : rien à annoncer ; apparues pendant le choix : on l'annonce
  const shownOnArrival = useRef(shown);
  if (!shown) return null;
  return (
    <div
      className={`nutrition-controls${shownOnArrival.current ? '' : ' nutrition-controls--new'}`}
    >
      <NutritionToggle />
      <div className="nutrition-controls__why">
        {facet?.source === 'explicit' ? null : <p role="status">{t('nutrition.shownForYou')}</p>}
        <button
          type="button"
          className="nutrition-toggle"
          onClick={() => dispatch({ type: 'dismissNutritionControls' })}
        >
          {t('nutrition.hide')}
        </button>
      </div>
    </div>
  );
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
