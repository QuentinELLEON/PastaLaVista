import type { DictionaryKey } from '../../i18n';
import type { Difficulty, DifficultyKind } from '../../usermodel/detectors/difficulty';

/** Conditions qu'un élément inactif peut déclarer pour que l'aide les explique. */
export type DisabledCondition =
  | 'choose-pasta'
  | 'choose-sauce'
  | 'choose-language'
  | 'language-unavailable'
  | 'empty-cart'
  | 'max-quantity';

export const EMPTY_CART = 'empty-cart' satisfies DisabledCondition;
export const CHOOSE_LANGUAGE = 'choose-language' satisfies DisabledCondition;
export const LANGUAGE_UNAVAILABLE = 'language-unavailable' satisfies DisabledCondition;

/** Geste proposé avec le message ; toutes les aides se referment. */
export type TargetedHelpAction = 'none' | 'open-help' | 'show-recap';

export interface TargetedHelpRule {
  /** Sert aussi à retenir qu'une aide refermée ne doit pas revenir. */
  id: string;
  kind: DifficultyKind;
  condition: DisabledCondition | null;
  message: DictionaryKey;
  action: TargetedHelpAction;
}

const blocked = (condition: DisabledCondition, message: DictionaryKey): TargetedHelpRule => ({
  id: `A15-blocked-${condition}`,
  kind: 'disabled-element',
  condition,
  message,
  action: 'none',
});

/**
 * Fiche A15 (docs/conception/02-adaptations.md) exprimée en données : à un problème observé
 * correspond une réponse précise. Aucune de ces règles ne change de profil ni de parcours.
 */
export const TARGETED_HELP_RULES: readonly TargetedHelpRule[] = [
  {
    id: 'A15-repeated-tap',
    kind: 'repeated-tap',
    condition: null,
    message: 'targetedHelp.repeatedTap',
    action: 'open-help',
  },
  blocked('choose-pasta', 'targetedHelp.choosePasta'),
  blocked('choose-sauce', 'targetedHelp.chooseSauce'),
  blocked('choose-language', 'targetedHelp.chooseLanguage'),
  blocked('language-unavailable', 'targetedHelp.languageUnavailable'),
  blocked('empty-cart', 'targetedHelp.emptyCart'),
  blocked('max-quantity', 'targetedHelp.maxQuantity'),
  {
    // Ni filtre ni comparateur dans l'application à ce jour : on renvoie vers l'aide « ? »
    id: 'A15-hesitant-scroll',
    kind: 'hesitant-scroll',
    condition: null,
    message: 'targetedHelp.hesitantScroll',
    action: 'open-help',
  },
  {
    id: 'A15-add-remove',
    kind: 'add-remove',
    condition: null,
    message: 'targetedHelp.addRemove',
    action: 'show-recap',
  },
  {
    id: 'A15-rejected-code',
    kind: 'rejected-code',
    condition: null,
    message: 'targetedHelp.codeFormat',
    action: 'open-help',
  },
];

export function findTargetedHelpRule(
  { kind, condition }: Pick<Difficulty, 'kind' | 'condition'>,
  rules: readonly TargetedHelpRule[] = TARGETED_HELP_RULES,
): TargetedHelpRule | null {
  return rules.find((rule) => rule.kind === kind && rule.condition === condition) ?? null;
}
