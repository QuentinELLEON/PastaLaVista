import {
  computeAllergens,
  isBundleKind,
  type OrderLineInput,
  type ProductDto,
} from '@pastalavista/shared';
import { hasDietaryFilters, type DietaryFilters } from '../../shared/dietary';
import type { Catalog } from './catalog';

type ProductIndex = Catalog['byId'];
type Line = Pick<OrderLineInput, 'productId' | 'options'>;
export type DietaryIssue = 'contains' | 'may-contain' | 'unknown' | 'diet';

export function productLine(productId: string): Line {
  return { productId, options: [] };
}

function matchesDiet(
  product: ProductDto | undefined,
  products: ProductIndex,
  diet: DietaryFilters['diets'][number],
  ancestors: ReadonlySet<string> = new Set(),
): boolean {
  if (!product || ancestors.has(product.id)) return false;
  const declared = product.dietTags.some(
    (tag) => tag.code === diet && (tag.code !== 'halal' || tag.certification.trim() !== ''),
  );
  if (declared) return true;
  if (diet === 'halal' || !isBundleKind(product.kind) || !product.compositionItems.length)
    return false;
  const path = new Set([...ancestors, product.id]);
  return product.compositionItems.every(({ productId }) =>
    matchesDiet(products.get(productId), products, diet, path),
  );
}

export function dietaryIssue(
  line: Line,
  products: ProductIndex,
  filters: DietaryFilters,
): DietaryIssue | null {
  if (!hasDietaryFilters(filters)) return null;
  if (filters.avoidedAllergens.length > 0) {
    const { allergens, allergenStatus } = computeAllergens(line, products);
    const relevant = allergens.filter(({ code }) => filters.avoidedAllergens.includes(code));
    if (relevant.some(({ presence }) => presence === 'contains')) return 'contains';
    if (relevant.length > 0) return 'may-contain';
    if (allergenStatus === 'unknown') return 'unknown';
  }
  const items = [line.productId, ...line.options.map(({ productId }) => productId)];
  return filters.diets.some((diet) =>
    items.some((id) => !matchesDiet(products.get(id), products, diet)),
  )
    ? 'diet'
    : null;
}

/** Pâtes préparées sans ingrédient contenant du gluten (des traces restent possibles). */
export function isGlutenFreeRecipe(product: ProductDto | undefined): boolean {
  return (
    product?.kind === 'pasta' &&
    !product.allergens.some(({ code, presence }) => code === 'gluten' && presence === 'contains')
  );
}

/**
 * Le client a choisi des pâtes sans gluten (assiette en cours ou panier). Ce n'est pas un régime
 * déduit : cela sert seulement à lui montrer les filtres, qu'il reste seul à cocher (D4, D9).
 */
export function choosesGlutenFreeRecipe(
  productIds: readonly (string | null)[],
  products: ProductIndex,
): boolean {
  return productIds.some((id) => id !== null && isGlutenFreeRecipe(products.get(id)));
}
