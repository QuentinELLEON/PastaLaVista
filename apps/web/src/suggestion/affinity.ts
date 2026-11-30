import type { OrderLine, ProductDto } from '@pastalavista/shared';
import { cartTotals } from '../domain/cart/cart';
import type { Catalog } from '../domain/catalog/catalog';
import { dietaryIssue, productLine } from '../domain/catalog/dietary';
import type { ProductAffinity } from '../shared/affinities';
import type { DietaryFilters } from '../shared/dietary';
import { foodTendency } from '../usermodel/detectors/affinity';

export function suggestAffinityProduct(
  affinity: ProductAffinity,
  catalog: Catalog,
  cart: readonly OrderLine[],
  filters: DietaryFilters,
): ProductDto | undefined {
  const chosen = new Set(cart.map((line) => line.productId));
  const eligible = catalog.products.filter(
    (product) =>
      (product.kind === 'composition' || product.kind === 'drink' || product.kind === 'dessert') &&
      product.id !== affinity.targetId &&
      !chosen.has(product.id) &&
      !dietaryIssue(productLine(product.id), catalog.byId, filters),
  );
  const matching = eligible.filter((product) =>
    affinity.tendency
      ? product.kind === 'composition' && foodTendency(product, catalog.byId) === affinity.tendency
      : affinity.categoryId !== null && product.categoryId === affinity.categoryId,
  );
  return affinity.protein ? sortByProtein(matching, catalog)[0] : matching[0];
}

export function sortByProtein(
  products: ProductDto[],
  catalog: Catalog,
  extraXl = false,
): ProductDto[] {
  const grams = (product: ProductDto) =>
    cartTotals(
      [
        {
          id: product.id,
          productId: product.id,
          quantity: 1,
          extraXl,
          options: [],
        },
      ],
      catalog,
    ).proteinG;
  return products.toSorted((a, b) => grams(b) - grams(a));
}
