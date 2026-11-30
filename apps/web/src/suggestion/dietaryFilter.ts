import type { OrderLine } from '@pastalavista/shared';
import type { Catalog } from '../domain/catalog/catalog';
import { dietaryIssue, productLine } from '../domain/catalog/dietary';
import type { DietaryFilters } from '../shared/dietary';
import type { SuggestionCandidate } from './types';

export function dietarySuggestionFilter(
  catalog: Catalog,
  cart: readonly OrderLine[],
  filters: DietaryFilters,
) {
  return (candidate: SuggestionCandidate): boolean => {
    if (candidate.kind === 'drink')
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
