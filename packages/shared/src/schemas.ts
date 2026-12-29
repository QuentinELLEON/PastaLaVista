import { z } from 'zod';
import {
  ALLERGEN_CODES,
  ALLERGEN_PRESENCES,
  ALLERGEN_STATUSES,
  OFFER_IDS,
  UNCERTIFIED_DIET_CODES,
  type ProductDietaryData,
} from './catalog';
import {
  DRAFT_CODE_DIGITS,
  DRAFT_CODE_PREFIX,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_CONVERSATION_ID_LENGTH,
  MAX_LINE_QUANTITY,
  MAX_LINES_PER_ORDER,
} from './constants';
import { LOCALES } from './locale';
import {
  COMPOSE_STEPS,
  DRAFT_ORIGINS,
  ORDER_MODES,
  PAYMENT_METHODS,
  hasPlateSelections,
} from './order';

export const localeSchema = z.enum(LOCALES);

export const productDietaryDataSchema = z.object({
  allergenStatus: z.enum(ALLERGEN_STATUSES),
  allergens: z.array(
    z.object({ code: z.enum(ALLERGEN_CODES), presence: z.enum(ALLERGEN_PRESENCES) }),
  ),
  dietTags: z.array(
    z.union([
      z.object({ code: z.enum(UNCERTIFIED_DIET_CODES) }),
      z.object({ code: z.literal('halal'), certification: z.string().trim().min(1) }),
    ]),
  ),
}) satisfies z.ZodType<ProductDietaryData>;

// Quatre chiffres (DRAFT_CODE_DIGITS), préfixe « PL » et tiret facultatifs
const DRAFT_CODE_PATTERN = new RegExp(`^(?:PL-?)?([0-9]{${DRAFT_CODE_DIGITS}})$`);

const quantitySchema = z.number().int().min(1).max(MAX_LINE_QUANTITY);

export const orderLineInputSchema = z.object({
  productId: z.string().min(1),
  quantity: quantitySchema,
  extraXl: z.boolean().default(false),
  options: z
    .array(z.object({ productId: z.string().min(1), quantity: quantitySchema }))
    .max(MAX_LINES_PER_ORDER)
    .default([]),
});

export const setFavoriteSchema = z.object({ line: orderLineInputSchema, selected: z.boolean() });
export type SetFavoriteRequest = z.infer<typeof setFavoriteSchema>;

const linesSchema = z.array(orderLineInputSchema).max(MAX_LINES_PER_ORDER);
const plateOptionsSchema = z.record(z.string().min(1), quantitySchema);
const plateInProgressSchema = z.object({
  step: z.enum(COMPOSE_STEPS),
  plate: z
    .object({
      pastaId: z.string().min(1).nullable(),
      extraXl: z.boolean(),
      sauceId: z.string().min(1).nullable(),
      toppings: plateOptionsSchema,
      extras: plateOptionsSchema,
    })
    .refine(hasPlateSelections, { message: 'Assiette en cours vide' })
    .refine(
      ({ toppings, extras, sauceId }) =>
        Object.keys(toppings).length + Object.keys(extras).length + Number(sauceId !== null) <=
        MAX_LINES_PER_ORDER,
      { message: 'Trop d’options dans l’assiette en cours' },
    ),
});

const draftContent = z.object({
  mode: z.enum(ORDER_MODES),
  locale: localeSchema,
  lines: linesSchema,
  plateInProgress: plateInProgressSchema.nullable().optional(),
  /** Seul l'identifiant de l'offre acceptée est reçu : jamais de montant. */
  offerId: z.enum(OFFER_IDS).nullable().optional(),
});

function hasDraftContent(draft: z.infer<typeof draftContent>): boolean {
  return draft.lines.length > 0 || draft.plateInProgress != null;
}

export const createDraftSchema = draftContent
  .extend({
    origin: z.enum(DRAFT_ORIGINS),
    customerId: z.string().min(1).nullable().default(null),
    /** Obligatoire pour un brouillon créé sur la borne. */
    kioskId: z.string().min(1).optional(),
  })
  .refine(hasDraftContent, { message: 'Commande vide', path: ['lines'] });
export type CreateDraftRequest = z.infer<typeof createDraftSchema>;

export const updateDraftSchema = draftContent.refine(hasDraftContent, {
  message: 'Commande vide',
  path: ['lines'],
});
export type UpdateDraftRequest = z.infer<typeof updateDraftSchema>;

/** Accepte « PL-4821 », « pl4821 » ou « 4821 » et renvoie la forme canonique. */
export function normalizeDraftCode(raw: string): string | null {
  const match = DRAFT_CODE_PATTERN.exec(raw.trim().toUpperCase());
  return match?.[1] ? `${DRAFT_CODE_PREFIX}${match[1]}` : null;
}

export const retrieveDraftSchema = z
  .object({
    kioskId: z.string().min(1),
    token: z.string().min(1).optional(),
    code: z.string().min(1).optional(),
  })
  .refine((body) => (body.token === undefined) !== (body.code === undefined), {
    message: 'Fournir soit « token », soit « code »',
  });
export type RetrieveDraftRequest = z.infer<typeof retrieveDraftSchema>;

export const payDraftSchema = z.object({
  kioskId: z.string().min(1),
  method: z.enum(PAYMENT_METHODS),
  useSavedCard: z.boolean().default(false),
});
export type PayDraftRequest = z.infer<typeof payDraftSchema>;

export const mockLoginSchema = z.object({ customerId: z.string().min(1) });
export const createLoginSessionSchema = z.object({ kioskId: z.string().min(1) });

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(MAX_CHAT_MESSAGE_LENGTH),
  locale: localeSchema,
  conversationId: z.string().min(1).max(MAX_CONVERSATION_ID_LENGTH).optional(),
  /** Client sans panier : l'assistant tient la commande dans un brouillon. */
  keepDraft: z.boolean().optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Retrait proposé par l'assistant, contrôlé par le client avant affichage. */
export const chatRemovalSchema = z.strictObject({ productIds: z.array(z.string().min(1)).min(1) });
export type ChatRemovalDto = z.infer<typeof chatRemovalSchema>;

export const catalogQuerySchema = z.object({
  locale: localeSchema.default('fr'),
  kind: z.string().optional(),
  categoryId: z.string().optional(),
});
