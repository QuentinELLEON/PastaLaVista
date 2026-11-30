import { unitNutrition, type ProductDto } from '@pastalavista/shared';
import type { FoodTendency, ProductAffinity } from '../../shared/affinities';
import { AFFINITY_THRESHOLDS } from './affinity.config';

type Products = ReadonlyMap<string, ProductDto>;
const COMPOSE_SECTIONS = {
  pasta: 'compose:pasta',
  sauce: 'compose:sauce',
  topping: 'compose:toppings',
  extra: 'compose:extras',
} as const;

export function relevantSections(product: ProductDto): string[] {
  const section =
    product.kind === 'pasta' ||
    product.kind === 'sauce' ||
    product.kind === 'topping' ||
    product.kind === 'extra'
      ? COMPOSE_SECTIONS[product.kind]
      : null;
  return [section, product.categoryId ? `menu:${product.categoryId}` : null].filter(
    (entry): entry is string => entry !== null,
  );
}

export function foodTendency(
  product: ProductDto,
  products: Products,
  path = new Set<string>(),
): FoodTendency | null {
  if (path.has(product.id)) return null;
  if (product.dietTags.some(({ code }) => code === 'meat' || code === 'poultry')) return 'meat';
  if (product.dietTags.some(({ code }) => code === 'vegetarian')) return 'vegetarian';
  if (product.kind !== 'composition' || !product.compositionItems.length) return null;
  const visited = new Set([...path, product.id]);
  const signals = product.compositionItems.map(({ productId }) => {
    const item = products.get(productId);
    return item ? foodTendency(item, products, visited) : null;
  });
  if (signals.includes('meat')) return 'meat';
  return signals.every((value) => value === 'vegetarian') ? 'vegetarian' : null;
}

export function detectAffinity(
  choice: ProductDto | undefined,
  viewedMs: (section: string) => number,
  products: Products,
): ProductAffinity | null {
  if (
    !choice ||
    !relevantSections(choice).some((section) => viewedMs(section) >= AFFINITY_THRESHOLDS.sectionMs)
  )
    return null;
  return {
    targetId: choice.id,
    categoryId: choice.categoryId,
    tendency: foodTendency(choice, products),
    protein:
      unitNutrition({ productId: choice.id, quantity: 1, extraXl: false, options: [] }, products)
        .proteinG >= AFFINITY_THRESHOLDS.proteinGrams,
  };
}

export function contradictsAffinity(
  current: ProductAffinity,
  choice: ProductDto,
  products: Products,
): boolean {
  const tendency = foodTendency(choice, products);
  if (current.tendency && tendency && current.tendency !== tendency) return true;
  return !!current.categoryId && !!choice.categoryId && current.categoryId !== choice.categoryId;
}
