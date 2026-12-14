import type { ChatReplyDto, ChatRequest, ChatSuggestionDto } from '@pastalavista/shared';
import type { Conversation, ConversationStore } from '../domain/ports/conversation-store';
import type { DraftTools } from '../domain/ports/draft-tools';
import type { MenuSource } from '../domain/ports/menu-source';
import type { ChatEngine, ChatOptions } from '../domain/ports/system';
import { CHAT_TEXTS } from './chat-texts';
import { COMMAND_WORDS, type Command } from './command-words';
import { detectDiets, detectIntent, detectNeeds, type Needs } from './intent';
import {
  allergenAnswer,
  calorieAnswer,
  dietIntro,
  matchesDiets,
  pickDistinctPlates,
  vegetarianAnswer,
  type Answer,
} from './menu-answers';
import { findMentions, mentions } from './menu-words';
import { OrderCommands, type OrderOutcome } from './order-commands';
import { buildCandidates, compareByNeed, type Candidate } from './plate-candidates';
import { detectSettings } from './setting-detector';

const MAX_SUGGESTIONS = 2;

function detectCommand(text: string): Command | undefined {
  return (['remove', 'add'] as const).find((command) => mentions(text, COMMAND_WORDS[command]));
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
 * Chatbot à règles : détecte un besoin ou une commande dans fr / en / ru, et ne propose que des
 * plats construits à partir du catalogue réel. Les messages ne sont jamais conservés ; seules les
 * dernières propositions et la référence du brouillon le sont, en mémoire vive et un temps limité.
 */
export class RuleBasedChatEngine implements ChatEngine {
  private readonly orders: OrderCommands;

  constructor(
    private readonly menu: MenuSource,
    drafts: DraftTools,
    private readonly conversations: ConversationStore,
  ) {
    this.orders = new OrderCommands(menu, drafts);
  }

  async reply(request: ChatRequest, options: ChatOptions = {}): Promise<ChatReplyDto> {
    const id = request.conversationId;
    const conversation = id ? await this.conversations.get(id) : null;
    // Les passages sur l'affichage sont retirés avant de chercher un besoin
    const { settings, remainder: text } = detectSettings(request.message);
    const command = detectCommand(text);
    let outcome = command ? await this.orders.handle(command, text, request, conversation) : null;
    let reply: ChatReplyDto | undefined;
    if (!outcome) {
      reply = await this.answer(request, text, settings);
      // « Ajoute » sans rien désigner ni autre demande : préciser au lieu de deviner
      if (command && reply.intent === 'fallback') outcome = this.orders.clarify(command, request);
    }
    if (outcome) {
      reply = {
        locale: request.locale,
        callStaff: false,
        ...(settings ? { settings } : {}),
        ...outcome.reply,
      };
    }
    return this.remember(reply as ChatReplyDto, { id, previous: conversation, outcome, options });
  }

  /** Retient les propositions et le brouillon, et rend l'identifiant de la conversation. */
  private async remember(
    reply: ChatReplyDto,
    {
      id,
      previous,
      outcome,
      options,
    }: {
      id: string | undefined;
      previous: Conversation | null;
      outcome: OrderOutcome | null;
      options: ChatOptions;
    },
  ): Promise<ChatReplyDto> {
    // Une commande ne remplace pas les propositions : « la deuxième » doit rester la même
    const proposed = !outcome && reply.suggestions.length > 0;
    const draft = outcome?.draft === undefined ? previous?.draft : (outcome.draft ?? undefined);
    if (!proposed && !draft && !previous) return reply;
    const conversationId = await this.conversations.save(
      id,
      {
        suggestions: proposed ? reply.suggestions : (previous?.suggestions ?? []),
        ...(draft ? { draft } : {}),
      },
      options.adoptConversationId,
    );
    return { ...reply, conversationId };
  }

  private async answer(
    request: ChatRequest,
    text: string,
    settings: ChatReplyDto['settings'],
  ): Promise<ChatReplyDto> {
    const texts = CHAT_TEXTS[request.locale];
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
