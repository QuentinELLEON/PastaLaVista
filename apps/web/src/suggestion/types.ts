import type { OrderLine, ProductDto, UiConfig } from '@pastalavista/shared';
import type { Catalog } from '../domain/catalog/catalog';

export type SuggestionMode = UiConfig['content']['upsell'];

type SuggestionKind = 'drink' | 'protein';

export type SuggestionTarget =
  | { readonly kind: 'drink'; readonly targetLineId: null }
  | { readonly kind: 'protein'; readonly targetLineId: string };

export type SuggestionCandidate = SuggestionTarget & {
  readonly productId: string;
};

export type Suggestion = SuggestionTarget & {
  id: SuggestionKind;
  products: ProductDto[];
  reason: 'complementary-drink' | 'additional-protein';
};

export interface SuggestionInput {
  mode: SuggestionMode;
  catalog: Catalog;
  cart: readonly OrderLine[];
  mandatoryFilters?: readonly ((candidate: SuggestionCandidate) => boolean)[];
  declinedOffers?: ReadonlySet<SuggestionKind>;
  stepClosed?: boolean;
}

export interface SuggestionEngine {
  suggest(input: SuggestionInput): Suggestion[];
}
