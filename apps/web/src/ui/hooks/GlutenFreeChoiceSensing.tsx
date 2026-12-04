import { useEffect } from 'react';
import { useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { choosesGlutenFreeRecipe } from '../../domain/catalog/dietary';
import { useCatalogState } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';

/**
 * Signale le choix de pâtes sans gluten : les filtres alimentaires passent alors en tête (L32).
 * Aucun filtre n'est coché à la place du client.
 */
export function GlutenFreeChoiceSensing() {
  const { state } = useSession();
  const { catalog } = useCatalogState();
  const { observeGlutenFreeChoice } = useAdaptation();
  const chosen = catalog
    ? choosesGlutenFreeRecipe(
        [state.plate.pastaId, ...state.cart.map((line) => line.productId)],
        catalog.byId,
      )
    : false;

  useEffect(() => observeGlutenFreeChoice(chosen), [chosen, observeGlutenFreeChoice]);

  return null;
}
