import type { Locale, OrderDraftDto, OrderLineInput, OrderMode } from '@pastalavista/shared';

/** Brouillon tel que l'assistant le voit : jamais d'identifiant de client. */
export type AssistantDraft = Omit<OrderDraftDto, 'customerId'>;

export interface DraftContent {
  mode: OrderMode;
  locale: Locale;
  lines: OrderLineInput[];
}

/** Refus d'un outil, identifié par son code (ex. DRAFT_EXPIRED, INTERNAL_ERROR). */
export class ToolRefusedError extends Error {
  constructor(
    tool: string,
    readonly code: string,
  ) {
    super(`Outil « ${tool} » refusé : ${code}`);
    this.name = 'ToolRefusedError';
  }
}

/** Commande préparée par l'assistant pour un client externe ; remplaçable en test. */
export interface DraftTools {
  createDraft(content: DraftContent): Promise<{ draft: AssistantDraft; token: string }>;
  getDraft(id: string, token: string): Promise<AssistantDraft>;
  updateDraft(id: string, token: string, content: DraftContent): Promise<AssistantDraft>;
}
