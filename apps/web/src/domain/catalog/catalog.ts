import {
  indexProducts,
  isBundleKind,
  type CategoryDto,
  type ProductDto,
  type ProductIndex,
  type ProductKind,
} from '@pastalavista/shared';

/** Catalogue côté client : produits localisés + index prêt pour le calcul des prix. */
export interface Catalog {
  categories: CategoryDto[];
  products: ProductDto[];
  byId: ReadonlyMap<string, ProductDto>;
  index: ProductIndex;
}

export function buildCatalog(products: ProductDto[], categories: CategoryDto[]): Catalog {
  return {
    categories: [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    products,
    byId: new Map(products.map((product) => [product.id, product])),
    index: indexProducts(products),
  };
}

export function productsOfKind(catalog: Catalog, kind: ProductKind): ProductDto[] {
  return catalog.products.filter((product) => product.kind === kind);
}

export function productsOfCategory(catalog: Catalog, categoryId: string): ProductDto[] {
  return catalog.products.filter(
    (product) =>
      product.categoryId === categoryId && product.kind !== 'pasta' && isMenuItem(product),
  );
}

/** Seuls les plats prêts à commander apparaissent dans les rubriques du menu (pas les ingrédients). */
function isMenuItem(product: ProductDto): boolean {
  return isBundleKind(product.kind) || product.kind === 'drink' || product.kind === 'dessert';
}

export const POPULAR_CATEGORY_ID = 'cat-populaires';
export const DRINKS_CATEGORY_ID = 'cat-boissons';
export const COMPOSE_CATEGORY_ID = 'cat-composer';

/**
 * Rubriques du menu, dans l'ordre du catalogue : la même liste sur la borne et le smartphone
 * (L30). « Composer » ouvre la composition de l'assiette ; une rubrique sans plat à commander
 * n'est montrée sur aucun des deux appareils.
 */
export function menuCategories(catalog: Catalog): CategoryDto[] {
  return catalog.categories.filter(
    (category) =>
      category.id === COMPOSE_CATEGORY_ID || productsOfCategory(catalog, category.id).length > 0,
  );
}
