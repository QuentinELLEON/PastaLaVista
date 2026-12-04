import type { OrderLine } from '@pastalavista/shared';
import type { Catalog } from '../domain/catalog/catalog';
import { dietaryIssue, productLine } from '../domain/catalog/dietary';
import type { DietaryFilters } from '../shared/dietary';
import type { SuggestionCandidate } from './types';

/** Filtre obligatoire (D9) : un produit écarté par un filtre alimentaire n'est jamais suggéré. */
export function dietarySuggestionFilter(
  catalog: Catalog,
  cart: readonly OrderLine[],
  filters: DietaryFilters,
) {
  return (candidate: SuggestionCandidate): boolean => {
    // L'offre duo vérifie elle-même qu'elle reste atteignable avec les filtres
    if (candidate.kind === 'offer') return true;
    if (candidate.kind !== 'topping')
      return !dietaryIssue(productLine(candidate.productId), catalog.byId, filters);
    const line = cart.find(({ id }) => id === candidate.targetLineId);
    return (
      line !== undefined &&
      !dietaryIssue(
        {
          ...line,
          options: [...line.options, { productId: candidate.productId, quantity: 1 }],
        },
        catalog.byId,
        filters,
      )
    );
  };
}
