import type { DietTag, ProductAllergen } from '@pastalavista/shared';

export const DIET_FILTERS = [
  'vegetarian',
  'vegan',
  'pork-free',
  'halal',
] as const satisfies readonly DietTag['code'][];

export interface DietaryFilters {
  avoidedAllergens: readonly ProductAllergen['code'][];
  diets: readonly (typeof DIET_FILTERS)[number][];
}

export const EMPTY_DIETARY_FILTERS: DietaryFilters = { avoidedAllergens: [], diets: [] };

export function hasDietaryFilters(filters: DietaryFilters): boolean {
  return filters.avoidedAllergens.length > 0 || filters.diets.length > 0;
}
