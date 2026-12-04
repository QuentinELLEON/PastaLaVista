import { useMemo } from 'react';
import type { OfferId } from '@pastalavista/shared';
import { useAdaptation, useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { STRATEGY_FLAGS, SUGGESTION_POLICY } from '../../adaptation/rules/suggestions.data';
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
  SuggestionStrategyId,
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

type FlaggedStrategy = keyof typeof STRATEGY_FLAGS;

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
  const { context } = useAdaptation();
  const catalog = useCatalog();
  const upsell = mode ?? (state.proteinMode ? 'need-based' : config.content.upsell);
  // Les stratégies suivent la UiConfig appliquée : un nouveau signal ne change les suggestions
  // qu'à la frontière d'étape, comme le reste de l'adaptation (L35)
  const strategyKey = (Object.keys(STRATEGY_FLAGS) as FlaggedStrategy[])
    .filter((id) => config.content[STRATEGY_FLAGS[id]])
    .join(',');
  const tendency = config.content.suggestTendency
    ? (context.user.affinities.value.find((affinity) => affinity.tendency !== null)?.tendency ??
      null)
    : null;
  const customer = state.customer;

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
      strategies: new Set(strategyKey ? (strategyKey.split(',') as SuggestionStrategyId[]) : []),
      // Historique du client reconnu : en mémoire pour la session, jamais renvoyé à l'API
      history: customer
        ? [
            ...(customer.usualOrder?.lines ?? []),
            ...customer.recentOrders.flatMap((order) => order.lines),
          ]
        : [],
      tendency,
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
    strategyKey,
    customer,
    tendency,
  ]);
  useReportSuggestions(suggestions);
  return suggestions;
}
