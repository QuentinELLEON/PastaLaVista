import {
  DRAFT_TOKEN_HEADER,
  KIOSK_LOGIN_SESSION_HEADER,
  type CategoryDto,
  chatRemovalSchema,
  chatSettingsSchema,
  type ChatReplyDto,
  type CreateDraftRequest,
  type CreateKioskLoginSessionResponse,
  type CustomerProfileDto,
  type DraftWithTokenResponse,
  type FavoriteDishDto,
  type KioskLoginSessionDto,
  type KioskLoginProof,
  type Locale,
  type MockLoginResponse,
  type OrderDraftDto,
  type PayDraftRequest,
  type PayDraftResponse,
  type ProductDto,
  type RetrieveDraftRequest,
  type SetFavoriteRequest,
  type UpdateDraftRequest,
} from '@pastalavista/shared';
import { request } from './apiClient';

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
const draftHeader = (token: string) => ({ [DRAFT_TOKEN_HEADER]: token });
const kioskHeader = ({ id, token }: KioskLoginProof) => ({
  ...bearer(token),
  [KIOSK_LOGIN_SESSION_HEADER]: id,
});
const orderHeaders = (token: string, loginId?: string) =>
  loginId ? kioskHeader({ id: loginId, token }) : draftHeader(token);

type FavoriteCredential = string | KioskLoginProof;
const favoriteHeaders = (credential: FavoriteCredential) =>
  typeof credential === 'string' ? bearer(credential) : kioskHeader(credential);

export const catalogApi = {
  categories: (locale: Locale) =>
    request<{ categories: CategoryDto[] }>(`/catalog/categories?locale=${locale}`).then(
      (r) => r.categories,
    ),
  products: (locale: Locale) =>
    request<{ products: ProductDto[] }>(`/catalog/products?locale=${locale}`).then(
      (r) => r.products,
    ),
};

export const authApi = {
  mockLogin: (customerId: string) =>
    request<MockLoginResponse>('/auth/mock-login', { method: 'POST', body: { customerId } }),
  me: (sessionToken: string) =>
    request<{ customer: CustomerProfileDto }>('/auth/me', { headers: bearer(sessionToken) }).then(
      (r) => r.customer,
    ),
  createKioskLoginSession: (kioskId: string) =>
    request<CreateKioskLoginSessionResponse>('/kiosk-login/sessions', {
      method: 'POST',
      body: { kioskId },
    }),
  getKioskLoginSession: ({ id, token }: KioskLoginProof) =>
    request<{ session: KioskLoginSessionDto }>(`/kiosk-login/sessions/${id}`, {
      headers: bearer(token),
    }).then((r) => r.session),
  confirmKioskLogin: (id: string, sessionToken: string) =>
    request<{ session: KioskLoginSessionDto }>(`/kiosk-login/sessions/${id}/confirm`, {
      method: 'POST',
      headers: bearer(sessionToken),
    }).then((r) => r.session),
  endKioskLoginSession: ({ id, token }: KioskLoginProof) =>
    request<void>(`/kiosk-login/sessions/${id}/end`, { method: 'POST', headers: bearer(token) }),
};

export const orderApi = {
  createDraft: (body: CreateDraftRequest, sessionToken?: string | null) =>
    request<DraftWithTokenResponse>('/order-drafts', {
      method: 'POST',
      body,
      headers: sessionToken ? bearer(sessionToken) : undefined,
    }),
  updateDraft: (id: string, token: string, body: UpdateDraftRequest, kioskLoginId?: string) =>
    request<{ draft: OrderDraftDto }>(`/order-drafts/${id}`, {
      method: 'PUT',
      body,
      headers: orderHeaders(token, kioskLoginId),
    }).then((r) => r.draft),
  getDraft: (id: string, token: string) =>
    request<{ draft: OrderDraftDto }>(`/order-drafts/${id}`, { headers: draftHeader(token) }).then(
      (r) => r.draft,
    ),
  retrieveDraft: (body: RetrieveDraftRequest) =>
    request<DraftWithTokenResponse>('/order-drafts/retrieve', { method: 'POST', body }),
  retrieveAccountDraft: (proof: KioskLoginProof) =>
    request<{ draft: OrderDraftDto | null }>('/order-drafts/retrieve-for-account', {
      method: 'POST',
      headers: kioskHeader(proof),
    }).then((r) => r.draft),
  pay: (id: string, token: string, body: PayDraftRequest, kioskLoginId?: string) =>
    request<PayDraftResponse>(`/order-drafts/${id}/pay`, {
      method: 'POST',
      body,
      headers: orderHeaders(token, kioskLoginId),
    }),
};

export const chatApi = {
  reply: (message: string, locale: Locale, conversationId?: string) =>
    request<ChatReplyDto>('/chat', {
      method: 'POST',
      body: { message, locale, conversationId },
    }).then(({ settings, remove, ...reply }): ChatReplyDto => {
      // Frontière : des réglages ou un retrait mal formés, ou avec un champ inconnu, sont ignorés
      const parsedSettings = chatSettingsSchema.safeParse(settings);
      const parsedRemoval = chatRemovalSchema.safeParse(remove);
      return {
        ...reply,
        ...(parsedSettings.success ? { settings: parsedSettings.data } : {}),
        ...(parsedRemoval.success ? { remove: parsedRemoval.data } : {}),
      };
    }),
};

export const favoriteApi = {
  list: (credential: FavoriteCredential) =>
    request<{ favorites: FavoriteDishDto[] }>('/favorites', {
      headers: favoriteHeaders(credential),
    }).then(({ favorites }) => favorites),
  set: (credential: FavoriteCredential, body: SetFavoriteRequest) =>
    request<{ favorites: FavoriteDishDto[] }>('/favorites', {
      method: 'PUT',
      body,
      headers: favoriteHeaders(credential),
    }).then(({ favorites }) => favorites),
};
