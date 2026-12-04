import { describeLine } from '../../domain/cart/cart';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { useSuggestions } from '../hooks/useSuggestions';
import { SuggestionOffer, isStepSuggestion } from './SuggestionOffer';

/** Emplacement « après l'ajout » : le complément du plat qui vient d'être ajouté, sous la main. */
export function AfterAddSuggestion({ variant }: { variant: 'kiosk' | 'phone' }) {
  const { state, dispatch, t } = useSession();
  const catalog = useCatalog();
  const dish = state.cart.find((line) => line.id === state.afterAddLineId);
  const [suggestion] = useSuggestions('after-add', { enabled: dish !== undefined });
  if (!dish || !isStepSuggestion(suggestion)) return null;
  return (
    <SuggestionOffer
      suggestion={suggestion}
      variant={variant}
      lead={t('suggest.withDish', { name: describeLine(dish, catalog).title })}
      onPicked={() => dispatch({ type: 'closeAfterAdd' })}
    />
  );
}
