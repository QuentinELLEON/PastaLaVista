import { useMemo } from 'react';
import type { OfferId } from '@pastalavista/shared';
import { useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { SUGGESTION_POLICY } from '../../adaptation/rules/suggestions.data';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { dietarySuggestionFilter } from '../../suggestion/dietaryFilter';
import { engineForProteinMode } from '../../suggestion/protein';
import type {
  Suggestion,
  SuggestionKind,
  SuggestionMode,
  SuggestionPlacement,
  SuggestionReason,
} from '../../suggestion/types';
import { useReportSuggestions } from './suggestionLog';

/** Onglet « Pour vous » : en tête du rail de la borne et des rubriques du smartphone (L34). */
export const FOR_YOU_TAB_ID = 'for-you';

interface Options {
  /** Le composant n'affiche pas l'emplacement : rien n'est calculé ni déclaré. */
  enabled?: boolean;
  mode?: SuggestionMode;
  stepClosed?: boolean;
  groupOffer?: OfferId | null;
  /** Le composant n'affiche que les suggestions de cette raison. */
  reason?: SuggestionReason;
}

/**
 * Seul point d'entrée des écrans vers le moteur de suggestions : même moteur, mêmes règles et
 * mêmes filtres obligatoires sur la borne et le smartphone.
 */
export function useSuggestions(
  placement: SuggestionPlacement,
  { enabled = true, mode, stepClosed = false, groupOffer = null, reason }: Options = {},
): Suggestion[] {
  const { state } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const upsell = mode ?? (state.proteinMode ? 'need-based' : config.content.upsell);
  const suggestions = useMemo(() => {
    if (!enabled) return [];
    const all = engineForProteinMode(state.proteinMode, catalog).suggest({
      placement,
      policy: SUGGESTION_POLICY,
      mode: upsell,
      catalog,
      cart: state.cart,
      mandatoryFilters: [dietarySuggestionFilter(catalog, state.cart, state.dietaryFilters)],
      declined: new Set(state.declinedSuggestions as SuggestionKind[]),
      stepClosed,
      targetLineId: state.afterAddLineId,
      affinity: state.affinity,
      groupOffer,
    });
    return reason ? all.filter((suggestion) => suggestion.reason === reason) : all;
  }, [
    enabled,
    placement,
    upsell,
    catalog,
    state.proteinMode,
    state.cart,
    state.dietaryFilters,
    state.declinedSuggestions,
    state.afterAddLineId,
    state.affinity,
    stepClosed,
    groupOffer,
    reason,
  ]);
  useReportSuggestions(suggestions);
  return suggestions;
}
