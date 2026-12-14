import type { ChatIntent, ChatSettingsDto } from '@pastalavista/shared';
import { KEYWORDS } from './chat-texts';
import type { Diet } from './menu-answers';
import { ALLERGEN_WORDS, DIET_WORDS, mentions, TOPIC_WORDS } from './menu-words';

const CENTS_PER_EURO = 100;
const DEFAULT_BUDGET_CENTS = 1000;
// Nombre en euros précédé ou suivi du symbole, ex. « moins de 12 € », « under 12 », « до 12 »
const AMOUNT_PATTERN = /([0-9]+(?:[.,][0-9]{1,2})?)/;

export interface Needs {
  slowCarbs: boolean;
  protein: boolean;
  budgetCents: number | null;
}

function includesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

function detectBudget(text: string): number | null {
  if (!includesAny(text, KEYWORDS.budget)) return null;
  const amount = AMOUNT_PATTERN.exec(text)?.[1];
  return amount
    ? Math.round(Number(amount.replace(',', '.')) * CENTS_PER_EURO)
    : DEFAULT_BUDGET_CENTS;
}

export function detectNeeds(text: string): Needs {
  return {
    slowCarbs: includesAny(text, KEYWORDS.slowCarbs),
    protein: includesAny(text, KEYWORDS.protein),
    budgetCents: detectBudget(text),
  };
}

export function hasNeed(needs: Needs): boolean {
  return needs.slowCarbs || needs.protein || needs.budgetCents !== null;
}

export function detectDiets(text: string): Diet[] {
  return (Object.keys(DIET_WORDS) as Diet[]).filter((diet) => mentions(text, DIET_WORDS[diet]));
}

/**
 * Une question sur les calories, et non un réglage d'affichage (« affichez les calories »). Elle
 * est aussi lue sur le message complet, car « combien de calories » est un indice d'affichage,
 * retiré du reste.
 */
function asksCalories(message: string, text: string, settings?: ChatSettingsDto): boolean {
  if (settings?.origin === 'explicit' || !mentions(message, TOPIC_WORDS.calories)) return false;
  return mentions(text, TOPIC_WORDS.calories) || mentions(message, TOPIC_WORDS.quantityQuestion);
}

/** Les commandes (ajouter, retirer) sont traitées à part. */
export type QuestionIntent = Exclude<ChatIntent, 'add-to-order' | 'remove-from-order'>;

/** L'ordre compte : employé, régime et allergènes passent avant les autres demandes. */
export function detectIntent(
  message: string,
  text: string,
  needs: Needs,
  settings?: ChatSettingsDto,
): QuestionIntent {
  if (includesAny(text, KEYWORDS.callStaff)) return 'call-staff';
  if (detectDiets(text).length) return 'diet';
  if (mentions(text, TOPIC_WORDS.allergens)) return 'allergens';
  // « Beaucoup de calories et de protéines » reste un besoin
  if (!needs.protein && !needs.slowCarbs && asksCalories(message, text, settings)) {
    return 'calories';
  }
  if (hasNeed(needs)) return 'recommend';
  if (mentions(text, Object.values(ALLERGEN_WORDS).flat())) return 'allergens';
  if (mentions(text, TOPIC_WORDS.payment)) return 'payment';
  if (includesAny(text, KEYWORDS.menu)) return 'show-menu';
  if (settings) return 'adjust-display';
  if (includesAny(`${text} `, KEYWORDS.greeting)) return 'greeting';
  return 'fallback';
}
