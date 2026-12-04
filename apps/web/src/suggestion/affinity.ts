import type { ProductDto } from '@pastalavista/shared';
import { cartTotals } from '../domain/cart/cart';
import type { Catalog } from '../domain/catalog/catalog';
import type { ProductAffinity } from '../shared/affinities';
import { foodTendency } from '../usermodel/detectors/affinity';

/**
 * Produits dans l'esprit d'une affinité observée, du plus proche au moins proche. Les filtres
 * alimentaires et le panier sont appliqués ensuite par le moteur, avant tout classement.
 */
export function affinityMatches(affinity: ProductAffinity, catalog: Catalog): ProductDto[] {
  const matching = catalog.products.filter(
    (product) =>
      (product.kind === 'composition' || product.kind === 'drink' || product.kind === 'dessert') &&
      product.id !== affinity.targetId &&
      (affinity.tendency
        ? product.kind === 'composition' &&
          foodTendency(product, catalog.byId) === affinity.tendency
        : affinity.categoryId !== null && product.categoryId === affinity.categoryId),
  );
  return affinity.protein ? sortByProtein(matching, catalog) : matching;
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
