import type { Suggestion, SuggestionCandidate, SuggestionInput } from './types';

export function selectStepOffer(
  ranked: readonly SuggestionCandidate[],
  { mode, catalog, stepClosed }: SuggestionInput,
): Suggestion[] {
  const first = ranked[0];
  if (stepClosed || !first) return [];

  // Le mode générique conserve un seul bloc avec plusieurs choix de boisson.
  const choices =
    mode === 'generic' && first.kind === 'drink'
      ? ranked.filter((candidate) => candidate.kind === 'drink')
      : [first];
  const products = choices.flatMap(({ productId }) => {
    const product = catalog.byId.get(productId);
    return product ? [product] : [];
  });
  if (products.length === 0) return [];

  const offer: Suggestion =
    first.kind === 'drink'
      ? { id: 'drink', kind: 'drink', targetLineId: null, products, reason: 'complementary-drink' }
      : {
          id: 'protein',
          kind: 'protein',
          targetLineId: first.targetLineId,
          products,
          reason: 'additional-protein',
        };
  return [offer];
}
