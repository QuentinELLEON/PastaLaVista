import type {
  ChatIntent,
  ChatReplyDto,
  ChatRequest,
  ChatSettingsDto,
  ChatSuggestionDto,
} from '@pastalavista/shared';
import type { ChatEngine } from '../domain/ports/system';
import type { MenuSource } from '../domain/ports/menu-source';
import { CHAT_TEXTS, KEYWORDS } from './chat-texts';
import {
  allergenAnswer,
  calorieAnswer,
  dietIntro,
  matchesDiets,
  pickDistinctPlates,
  vegetarianAnswer,
  type Answer,
  type Diet,
} from './menu-answers';
import { ALLERGEN_WORDS, DIET_WORDS, findMentions, mentions, TOPIC_WORDS } from './menu-words';
import { buildCandidates, compareByNeed, type Candidate } from './plate-candidates';
import { detectSettings } from './setting-detector';

const CENTS_PER_EURO = 100;
const DEFAULT_BUDGET_CENTS = 1000;
const MAX_SUGGESTIONS = 2;
// Nombre en euros précédé ou suivi du symbole, ex. « moins de 12 € », « under 12 », « до 12 »
const AMOUNT_PATTERN = /([0-9]+(?:[.,][0-9]{1,2})?)/;

interface Needs {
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

function detectNeeds(text: string): Needs {
  return {
    slowCarbs: includesAny(text, KEYWORDS.slowCarbs),
    protein: includesAny(text, KEYWORDS.protein),
    budgetCents: detectBudget(text),
  };
}

function hasNeed(needs: Needs): boolean {
  return needs.slowCarbs || needs.protein || needs.budgetCents !== null;
}

function detectDiets(text: string): Diet[] {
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

/** L'ordre compte : employé, régime et allergènes passent avant les autres demandes. */
function detectIntent(
  message: string,
  text: string,
  needs: Needs,
  settings?: ChatSettingsDto,
): ChatIntent {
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

function toSuggestion(candidate: Candidate, index: number): ChatSuggestionDto {
  return {
    id: `suggestion-${index + 1}`,
    title: candidate.title,
    lines: [candidate.line],
    totals: candidate.totals,
  };
}

/**
 * Chatbot à règles : détecte un besoin (sucres lents, protéines, budget) dans fr / en / ru
 * puis propose uniquement des plats construits à partir du catalogue réel. Aucun message n'est conservé.
 */
export class RuleBasedChatEngine implements ChatEngine {
  constructor(private readonly menu: MenuSource) {}

  async reply(request: ChatRequest): Promise<ChatReplyDto> {
    const texts = CHAT_TEXTS[request.locale];
    // Les passages sur l'affichage sont retirés avant de chercher un besoin
    const { settings, remainder: text } = detectSettings(request.message);
    const needs = detectNeeds(text);
    const intent = detectIntent(request.message, text, needs, settings);
    const base = {
      locale: request.locale,
      intent,
      callStaff: intent === 'call-staff',
      suggestions: [],
      ...(settings ? { settings } : {}),
    };

    switch (intent) {
      case 'adjust-display':
        return {
          ...base,
          text: settings?.origin === 'inferred' ? texts.proposeDisplay : texts.adjustDisplay,
        };
      case 'call-staff':
        return { ...base, text: texts.callStaff };
      // Salutation, paiement, employé : réponse directe, le menu n'est pas lu
      case 'payment':
        return { ...base, text: texts.payment };
      case 'greeting':
        return { ...base, text: texts.greeting };
      case 'fallback':
        return { ...base, text: texts.fallback };
      case 'show-menu':
        return { ...base, text: texts.menu, suggestions: await this.popularSuggestions(request) };
      case 'recommend':
        return this.recommend(request, needs, base);
      case 'allergens':
        return { ...base, ...(await this.allergens(text, request)) };
      case 'diet':
        return this.diet(text, request, needs, base);
      case 'calories':
        return { ...base, ...(await this.calories(request)) };
    }
  }

  private async allergens(text: string, request: ChatRequest): Promise<Answer> {
    const products = await this.menu.listProducts(request.locale);
    const question = findMentions(text, products, { allergens: true });
    return allergenAnswer(question, products, request.locale);
  }

  private async calories(request: ChatRequest): Promise<Answer> {
    const products = await this.menu.listProducts(request.locale);
    const named = findMentions(request.message, products, { allergens: false }).products;
    if (named.length) return calorieAnswer(named, products, request.locale);
    return {
      text: CHAT_TEXTS[request.locale].caloriesPopular,
      suggestions: buildCandidates(products)
        .filter((candidate) => candidate.isComposition)
        .map(toSuggestion),
    };
  }

  /** « Sans gluten » ou « végétarien » : propose des plats, ou renseigne sur un produit cité. */
  private async diet(
    text: string,
    request: ChatRequest,
    needs: Needs,
    base: Omit<ChatReplyDto, 'text'>,
  ): Promise<ChatReplyDto> {
    const { locale } = request;
    const diets = detectDiets(text);
    const products = await this.menu.listProducts(locale);
    // « Des fusilli sans gluten » est une envie ; « les penne sont-elles sans gluten ? » une question
    const named = findMentions(text, products, { allergens: false }).products.filter(
      (p) => p.id !== 'pasta-gluten-free',
    );
    if (named.length) {
      if (diets.includes('glutenFree')) {
        const question = { products: named, allergens: ['gluten' as const] };
        return { ...base, intent: 'allergens', ...allergenAnswer(question, products, locale) };
      }
      return { ...base, ...vegetarianAnswer(named, products, locale) };
    }

    const index = new Map(products.map((p) => [p.id, p]));
    const matching = buildCandidates(products)
      .filter((c) => matchesDiets(c.line, diets, index))
      .filter((c) => needs.budgetCents === null || c.totals.totalCents <= needs.budgetCents)
      .filter((c) => !needs.slowCarbs || c.slowCarbs)
      .sort(
        needs.protein || needs.slowCarbs
          ? compareByNeed
          : (a, b) => a.totals.totalCents - b.totals.totalCents,
      );
    if (!matching.length) return { ...base, text: CHAT_TEXTS[locale].noDietMatch };
    return {
      ...base,
      text: dietIntro(diets, locale),
      suggestions: pickDistinctPlates(matching, MAX_SUGGESTIONS).map(toSuggestion),
    };
  }

  private async popularSuggestions(request: ChatRequest): Promise<ChatSuggestionDto[]> {
    const products = await this.menu.listProducts(request.locale);
    return buildCandidates(products)
      .filter((candidate) => candidate.isComposition)
      .map(toSuggestion);
  }

  private async recommend(
    request: ChatRequest,
    needs: Needs,
    base: Omit<ChatReplyDto, 'text'>,
  ): Promise<ChatReplyDto> {
    const texts = CHAT_TEXTS[request.locale];
    const candidates = buildCandidates(await this.menu.listProducts(request.locale));
    const matching = candidates
      .filter((c) => !needs.slowCarbs || c.slowCarbs)
      .filter((c) => needs.budgetCents === null || c.totals.totalCents <= needs.budgetCents)
      .sort(compareByNeed);

    if (matching.length === 0) {
      const cheapest = [...candidates].sort((a, b) => a.totals.totalCents - b.totals.totalCents)[0];
      return {
        ...base,
        text: texts.budgetTooLow,
        suggestions: cheapest ? [toSuggestion(cheapest, 0)] : [],
      };
    }
    const best = matching[0] as Candidate;
    const popular = matching.find((c) => c.isComposition && c !== best);
    const picks = [best, ...(popular ? [popular] : [])].slice(0, MAX_SUGGESTIONS);
    return { ...base, text: texts.recommend, suggestions: picks.map(toSuggestion) };
  }
}
