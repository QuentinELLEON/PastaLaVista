import type { ReactNode } from 'react';
import type { ProductDto } from '@pastalavista/shared';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { suggestAffinityProduct } from '../../suggestion/affinity';
import { dietaryIssue, productLine } from '../../domain/catalog/dietary';
import { Button } from './Button';

export function AffinitySuggestions({
  renderProduct,
}: {
  renderProduct: (product: ProductDto) => ReactNode;
}) {
  const { state, dispatch, t } = useSession();
  const catalog = useCatalog();
  if (!state.affinity) return null;
  const suggestion = suggestAffinityProduct(
    state.affinity,
    catalog,
    state.cart,
    state.dietaryFilters,
  );
  const offerProtein =
    state.affinity.protein &&
    !state.proteinMode &&
    state.nutritionChoice !== false &&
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
