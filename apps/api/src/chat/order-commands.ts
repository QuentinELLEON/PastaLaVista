import {
  indexProducts,
  type ChatReplyDto,
  type ChatRequest,
  type ChatSuggestionDto,
  type OrderLineInput,
  type ProductDto,
  type ProductKind,
} from '@pastalavista/shared';
import type { Conversation } from '../domain/ports/conversation-store';
import {
  ToolRefusedError,
  type AssistantDraft,
  type DraftTools,
} from '../domain/ports/draft-tools';
import type { MenuSource } from '../domain/ports/menu-source';
import {
  KIND_WORDS,
  LAST_WORDS,
  ORDINAL_WORDS,
  PRONOUN_WORDS,
  type Command,
} from './command-words';
import { dishEntries } from './menu-answers';
import { findMentions, mentions } from './menu-words';
import { ORDER_TEXTS, type OrderTexts } from './order-texts';

/** Un plat servi seul : les sauces, garnitures et suppléments n'en sont pas. */
const DISH_KINDS: readonly ProductKind[] = ['pasta', 'composition', 'formula', 'drink', 'dessert'];

export interface OrderOutcome {
  reply: Pick<ChatReplyDto, 'intent' | 'text' | 'suggestions' | 'remove' | 'draft'>;
  /** Nouvelle référence du brouillon ; null quand il n'est plus modifiable. */
  draft?: Conversation['draft'] | null;
}

interface Context {
  request: ChatRequest;
  conversation: Conversation | null;
  products: ProductDto[];
  texts: OrderTexts;
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

const names = (products: ProductDto[]) => products.map((p) => p.name).join(', ');

/** « La première », « la dernière » ou « ça » : une des dernières propositions, sinon rien. */
function pointedSuggestion(
  text: string,
  conversation: Conversation | null,
): ChatSuggestionDto | null | undefined {
  const suggestions = conversation?.suggestions ?? [];
  const rank = ORDINAL_WORDS.findIndex((words) => mentions(text, words));
  if (rank >= 0) return suggestions[rank] ?? null;
  if (mentions(text, LAST_WORDS)) return suggestions.at(-1) ?? null;
  // « Ajoute-la » : pronom en fin de phrase
  const pronoun = mentions(text, PRONOUN_WORDS) || /[\s-](la|le)\W*$/.test(text);
  if (!pronoun) return undefined;
  return suggestions.length === 1 ? (suggestions[0] ?? null) : null;
}

function mentionedKind(text: string): ProductKind | undefined {
  return (['drink', 'dessert'] as const).find((kind) => mentions(text, KIND_WORDS[kind]));
}

type Addition = { picked: ChatSuggestionDto[] } | { question: string } | null;

/** Ce que le client veut ajouter, ou la précision à demander ; null : aucune référence. */
function resolveAddition(text: string, { products, conversation, texts }: Context): Addition {
  const pointed = pointedSuggestion(text, conversation);
  if (pointed !== undefined) return pointed ? { picked: [pointed] } : { question: texts.whichOne };

  const named = findMentions(text, products, { allergens: false }).products;
  if (named.length) {
    const entries = dishEntries(named, indexProducts(products));
    const ofKind = (kind: ProductKind) => names(products.filter((p) => p.kind === kind));
    if (entries.some(({ kind }) => !DISH_KINDS.includes(kind))) {
      return { question: fill(texts.needPasta, { list: ofKind('pasta') }) };
    }
    if (entries.some(({ kind, line }) => kind === 'pasta' && !line.options.length)) {
      return { question: fill(texts.needSauce, { list: ofKind('sauce') }) };
    }
    return {
      picked: entries.map(({ title, line, totals }, i) => ({
        id: `suggestion-${i + 1}`,
        title,
        lines: [line],
        totals,
      })),
    };
  }

  const kind = mentionedKind(text);
  if (!kind) return null;
  return { question: fill(texts.choose, { list: names(products.filter((p) => p.kind === kind)) }) };
}

type Removal = { productIds: string[] } | { question: string } | null;

function resolveRemoval(text: string, { products, conversation, texts }: Context): Removal {
  const pointed = pointedSuggestion(text, conversation);
  if (pointed !== undefined) {
    if (!pointed) return { question: texts.whichOne };
    return { productIds: pointed.lines.map((line) => line.productId) };
  }
  const named = findMentions(text, products, { allergens: false }).products;
  if (named.length) {
    const dishes = named.filter((p) => DISH_KINDS.includes(p.kind));
    if (!dishes.length) return { question: texts.wholeDishesOnly };
    return { productIds: dishes.map((p) => p.id) };
  }
  const kind = mentionedKind(text);
  return kind ? { productIds: products.filter((p) => p.kind === kind).map((p) => p.id) } : null;
}

/**
 * « Ajoute la première », « enlève la boisson ». Pour l'application web, le panier du navigateur
 * reste la référence : on propose seulement. Pour un client externe (`keepDraft`), la commande
 * est tenue dans un brouillon, par les outils MCP.
 */
export class OrderCommands {
  constructor(
    private readonly menu: MenuSource,
    private readonly drafts: DraftTools,
  ) {}

  /** null : le message ne désigne rien, il est traité comme une autre demande. */
  async handle(
    command: Command,
    text: string,
    request: ChatRequest,
    conversation: Conversation | null,
  ): Promise<OrderOutcome | null> {
    const context: Context = {
      request,
      conversation,
      products: await this.menu.listProducts(request.locale),
      texts: ORDER_TEXTS[request.locale],
    };
    return command === 'add' ? this.add(text, context) : this.remove(text, context);
  }

  /** La commande sans rien à désigner : demander au lieu de deviner. */
  clarify(command: Command, request: ChatRequest): OrderOutcome {
    return answer(command, ORDER_TEXTS[request.locale].whichOne);
  }

  private async add(text: string, context: Context): Promise<OrderOutcome | null> {
    const addition = resolveAddition(text, context);
    if (!addition) return null;
    if ('question' in addition) return answer('add', addition.question);
    const { picked } = addition;
    if (!context.request.keepDraft) {
      return {
        reply: { intent: 'add-to-order', text: context.texts.confirmAdd, suggestions: picked },
      };
    }
    const lines = picked.flatMap((suggestion) => suggestion.lines);
    const list = picked.map(({ title }) => title).join(', ');
    const reference = context.conversation?.draft;
    if (!reference) {
      const created = await this.drafts.createDraft(this.content(context, lines));
      return this.done('add', context, created.draft, list, {
        id: created.draft.id,
        token: created.token,
      });
    }
    return this.change('add', context, reference, (current) => ({
      lines: [...current, ...lines],
      list,
    }));
  }

  private async remove(text: string, context: Context): Promise<OrderOutcome | null> {
    const removal = resolveRemoval(text, context);
    if (!removal) return null;
    if ('question' in removal) return answer('remove', removal.question);
    const { productIds } = removal;
    const { request, texts, conversation, products } = context;
    if (!request.keepDraft) {
      const reply = answer('remove', texts.confirmRemove).reply;
      return { reply: { ...reply, remove: { productIds } } };
    }
    if (!conversation?.draft) return answer('remove', texts.noDraft);
    return this.change('remove', context, conversation.draft, (current) => {
      const removed = current.filter((line) => productIds.includes(line.productId));
      if (!removed.length) return { message: texts.notInOrder };
      const lines = current.filter((line) => !removed.includes(line));
      if (!lines.length) return { message: texts.lastItem };
      const list = names(products.filter((p) => removed.some((l) => l.productId === p.id)));
      return { lines, list };
    });
  }

  /** Relit puis remplace le brouillon ; une commande fermée ou partie à la borne est oubliée. */
  private async change(
    command: Command,
    context: Context,
    reference: NonNullable<Conversation['draft']>,
    edit: (
      lines: OrderLineInput[],
    ) => { lines: OrderLineInput[]; list: string } | { message: string },
  ): Promise<OrderOutcome> {
    const closed: OrderOutcome = { ...answer(command, context.texts.closed), draft: null };
    try {
      const current = await this.drafts.getDraft(reference.id, reference.token);
      if (current.status !== 'draft') return closed;
      const next = edit(
        current.lines.map(({ productId, quantity, extraXl, options }) => ({
          productId,
          quantity,
          extraXl,
          options,
        })),
      );
      if ('message' in next) return answer(command, next.message);
      const draft = await this.drafts.updateDraft(
        reference.id,
        reference.token,
        this.content(context, next.lines),
      );
      return this.done(command, context, draft, next.list, reference);
    } catch (error) {
      // Une panne n'est pas un refus : elle remonte au format d'erreur de l'API
      if (error instanceof ToolRefusedError && error.code !== 'INTERNAL_ERROR') return closed;
      throw error;
    }
  }

  private content({ request }: Context, lines: OrderLineInput[]) {
    // Le mode (sur place ou à emporter) se choisit ensuite à la borne
    return { mode: 'dine-in' as const, locale: request.locale, lines };
  }

  private done(
    command: Command,
    { request, texts }: Context,
    draft: AssistantDraft,
    list: string,
    reference: NonNullable<Conversation['draft']>,
  ): OrderOutcome {
    const total = new Intl.NumberFormat(request.locale, {
      style: 'currency',
      currency: 'EUR',
    }).format(draft.totals.totalCents / 100);
    const template = command === 'add' ? texts.added : texts.removed;
    const lines = draft.lines.map(({ productId, quantity, extraXl, options }) => ({
      productId,
      quantity,
      extraXl,
      options,
    }));
    return {
      reply: {
        ...answer(command, fill(template, { list, code: draft.code, total })).reply,
        draft: { code: draft.code, lines, totals: draft.totals },
      },
      draft: reference,
    };
  }
}

function answer(command: Command, text: string): OrderOutcome {
  const intent = command === 'add' ? 'add-to-order' : 'remove-from-order';
  return { reply: { intent, text, suggestions: [] } };
}
