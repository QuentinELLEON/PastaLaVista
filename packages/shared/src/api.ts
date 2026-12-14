import type { ChatSettingsDto } from './displaySettings';
import type { Locale } from './locale';
import type {
  OrderLine,
  OrderLineInput,
  OrderMode,
  OrderDraftDto,
  PaymentMethod,
  Totals,
} from './order';
import type { ChatRemovalDto } from './schemas';

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface SavedCardDto {
  brand: string;
  last4: string;
}

/** Commande passée, telle qu'affichée dans « Mes favoris » : contenu et date, aucun montant ni paiement. */
export interface PastOrderDto {
  id: string;
  createdAt: string;
  lines: OrderLine[];
}

export interface FavoriteDishDto {
  id: string;
  line: OrderLineInput;
}

/** L’identité d’un favori ignore la quantité dans le panier et l’ordre des options. */
export function favoriteDishKey(line: OrderLineInput): string {
  const options = line.options
    .map(({ productId, quantity }) => JSON.stringify([productId, quantity]))
    .sort();
  return JSON.stringify([line.productId, line.extraXl, options]);
}

export interface CustomerProfileDto {
  id: string;
  displayName: string;
  locale: Locale;
  /** Nombre de commandes passées : sert à reconnaître un habitué (règle RU1). */
  orderCount: number;
  usualOrder: { mode: OrderMode; lines: OrderLine[] } | null;
  savedCard: SavedCardDto | null;
  /** Dernières commandes, de la plus récente à la plus ancienne (historique volontairement court). */
  recentOrders: PastOrderDto[];
}

export interface MockLoginResponse {
  sessionToken: string;
  customer: CustomerProfileDto;
}

export const LOGIN_SESSION_STATUSES = ['pending', 'authenticated', 'expired'] as const;
export type LoginSessionStatus = (typeof LOGIN_SESSION_STATUSES)[number];

export interface KioskLoginSessionDto {
  id: string;
  kioskId: string;
  status: LoginSessionStatus;
  expiresAt: string;
  /** Présent uniquement quand la session est authentifiée. */
  customer: CustomerProfileDto | null;
}

export const KIOSK_LOGIN_SESSION_HEADER = 'x-kiosk-login-session';

export interface KioskLoginProof {
  id: string;
  token: string;
}

export interface CreateKioskLoginSessionResponse {
  session: KioskLoginSessionDto;
  /** Renvoyé uniquement à la borne qui affiche le QR. */
  kioskToken: string;
}

export interface DraftWithTokenResponse {
  draft: OrderDraftDto;
  /** Jeton à usage unique, à présenter à la borne (QR code). */
  token: string;
  /** Renseigné à la récupération : la borne reconnaît le client qui a préparé la commande. */
  customer?: CustomerProfileDto | null;
}

export interface OrderDto {
  id: string;
  number: number;
  displayNumber: string;
  draftId: string;
  customerId: string | null;
  mode: OrderMode;
  locale: Locale;
  lines: OrderLine[];
  totals: Totals;
  status: 'sent-to-kitchen' | 'completed';
  createdAt: string;
}

export interface PaymentDto {
  id: string;
  orderId: string;
  amountCents: number;
  method: PaymentMethod;
  cardLast4: string | null;
  createdAt: string;
}

export interface KitchenTicketDto {
  id: string;
  orderId: string;
  displayNumber: string;
  status: 'queued' | 'preparing' | 'ready';
  lines: OrderLineInput[];
  mode: OrderMode;
  createdAt: string;
}

export interface PayDraftResponse {
  order: OrderDto;
  payment: PaymentDto;
  ticket: KitchenTicketDto;
}

export const CHAT_INTENTS = [
  'greeting',
  'recommend',
  'show-menu',
  'call-staff',
  'adjust-display',
  'allergens',
  'diet',
  'calories',
  'payment',
  'add-to-order',
  'remove-from-order',
  'fallback',
] as const;
export type ChatIntent = (typeof CHAT_INTENTS)[number];

export interface ChatSuggestionDto {
  id: string;
  title: string;
  lines: OrderLineInput[];
  totals: Totals;
}

export interface ChatDraftDto {
  code: string;
  lines: OrderLineInput[];
  totals: Totals;
}

export interface ChatReplyDto {
  intent: ChatIntent;
  locale: Locale;
  text: string;
  suggestions: ChatSuggestionDto[];
  /** Le client demande un humain : l'UI affiche l'appel d'un employé. */
  callStaff: boolean;
  /** Réglages d'écran proposés : l'assistant ne touche jamais l'écran lui-même. */
  settings?: ChatSettingsDto;
  /** À renvoyer avec le message suivant pour qu'il soit compris (« la première »). */
  conversationId?: string;
  /** Retrait proposé : le client le confirme, sur son propre panier. */
  remove?: ChatRemovalDto;
  /** Commande tenue par l'assistant, seulement avec `keepDraft`. */
  draft?: ChatDraftDto;
}
