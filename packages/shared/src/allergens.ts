import {
  ALLERGEN_CODES,
  isBundleKind,
  type AllergenDeclaration,
  type ProductAllergen,
  type ProductDto,
} from './catalog';
import type { OrderLineInput } from './order';

type AllergenProduct = Pick<ProductDto, 'kind' | 'compositionItems' | keyof AllergenDeclaration>;

/** Cumule le produit de base, ses ingrédients et les options d'une assiette. */
export function computeAllergens(
  line: Pick<OrderLineInput, 'productId' | 'options'>,
  products: ReadonlyMap<string, AllergenProduct>,
): AllergenDeclaration {
  const presences = new Map<ProductAllergen['code'], ProductAllergen['presence']>();
  let allergenStatus: AllergenDeclaration['allergenStatus'] = 'declared';
  const visiting = new Set<string>();

  function visit(id: string): void {
    const product = products.get(id);
    if (!product || visiting.has(id)) {
      allergenStatus = 'unknown';
      return;
    }
    if (isBundleKind(product.kind)) {
      if (product.compositionItems.length === 0) allergenStatus = 'unknown';
      visiting.add(id);
      for (const item of product.compositionItems) visit(item.productId);
      visiting.delete(id);
      return;
    }

    if (product.allergenStatus === 'unknown') allergenStatus = 'unknown';
    // Même incomplète, la déclaration conserve les présences connues.
    for (const { code, presence } of product.allergens) {
      if (presence === 'contains' || !presences.has(code)) presences.set(code, presence);
    }
  }

  visit(line.productId);
  for (const option of line.options) visit(option.productId);

  return {
    allergenStatus,
    allergens: ALLERGEN_CODES.flatMap((code) => {
      const presence = presences.get(code);
      return presence ? [{ code, presence }] : [];
    }),
  };
}
