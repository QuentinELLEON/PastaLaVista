import type { ReactNode } from 'react';
import type { ProductDto } from '@pastalavista/shared';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { requestedSettings } from '../../domain/session/displaySettings';
import { dietaryIssue, productLine } from '../../domain/catalog/dietary';
import { useSuggestions } from '../hooks/useSuggestions';
import { Button } from './Button';

/**
 * Bloc « Dans le même esprit » des autres rubriques. Son produit vient du moteur de suggestions
 * (règle d'affinité de l'onglet « Pour vous ») ; sur l'onglet lui-même, il y figure déjà.
 */
export function AffinitySuggestions({
  renderProduct,
  showProduct = true,
}: {
  renderProduct: (product: ProductDto) => ReactNode;
  showProduct?: boolean;
}) {
  const { state, dispatch, t } = useSession();
  const catalog = useCatalog();
  const forYou = useSuggestions('for-you', {
    enabled: state.affinity !== null && showProduct,
    reason: 'affinity',
  });
  if (!state.affinity) return null;
  const suggestion = forYou[0]?.products[0];
  const offerProtein =
    state.affinity.protein &&
    !state.proteinMode &&
    requestedSettings(state.display).showNutrition !== false &&
    !dietaryIssue(productLine(state.affinity.targetId), catalog.byId, state.dietaryFilters);
  if (!suggestion && !offerProtein) return null;
  return (
    <section className="affinity-suggestions" aria-label={t('affinity.title')}>
      <h2>{t('affinity.title')}</h2>
      {suggestion ? renderProduct(suggestion) : null}
      <div className="affinity-suggestions__actions">
        {offerProtein ? (
          <Button onClick={() => dispatch({ type: 'setProteinMode', enabled: true })}>
            {t('affinity.showProtein')}
          </Button>
        ) : null}
        <Button onClick={() => dispatch({ type: 'dismissAffinity' })}>
          {t('affinity.ignore')}
        </Button>
      </div>
    </section>
  );
}
