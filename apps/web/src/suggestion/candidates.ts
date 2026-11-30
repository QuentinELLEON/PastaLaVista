import { productsOfKind } from '../domain/catalog/catalog';
import type { SuggestionCandidate, SuggestionInput } from './types';

// L'ordre historique privilégie le supplément le moins cher.
const PROTEIN_PRODUCT_IDS = ['top-oeuf', 'top-thon', 'top-poulet'];

export function getCandidates({ mode, catalog, cart }: SuggestionInput): SuggestionCandidate[] {
  const drinks = productsOfKind(catalog, 'drink').map((product): SuggestionCandidate => ({
    kind: 'drink',
    productId: product.id,
    targetLineId: null,
  }));
  if (mode !== 'need-based') return drinks;

  const target = cart.findLast((line) => {
    const kind = catalog.byId.get(line.productId)?.kind;
    return kind === 'pasta' || kind === 'composition';
  });
  if (!target) return drinks;

  const proteins = PROTEIN_PRODUCT_IDS.map((productId): SuggestionCandidate => ({
    kind: 'protein',
    productId,
    targetLineId: target.id,
  }));
  return [...proteins, ...drinks];
}
