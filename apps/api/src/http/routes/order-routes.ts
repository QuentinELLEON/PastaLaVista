import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  chatRequestSchema,
  createDraftSchema,
  payDraftSchema,
  retrieveDraftSchema,
  updateDraftSchema,
  type DraftWithTokenResponse,
  type PayDraftResponse,
} from '@pastalavista/shared';
import type { Container } from '../../composition-root';
import {
  bearerToken,
  draftToDto,
  draftToken,
  kioskLoginSessionId,
  orderToDto,
  paymentToDto,
  ticketToDto,
} from '../helpers';

const HTTP_CREATED = 201;

export function orderRoutes(app: FastifyInstance, container: Container): void {
  async function authorizeDraft(request: FastifyRequest, id: string) {
    const loginId = kioskLoginSessionId(request);
    if (!loginId) return { token: draftToken(request), loginId };
    const kiosk = await container.auth.authorizedKiosk(loginId, bearerToken(request));
    return { token: await container.drafts.authorizeAccountDraft(id, kiosk), loginId };
  }

  app.post('/order-drafts', async (request, reply) => {
    const input = createDraftSchema.parse(request.body);
    const token = bearerToken(request);
    const customerId = token ? await container.auth.authenticatedCustomerId(token) : undefined;
    const draft = await container.drafts.create(input, customerId);
    const response: DraftWithTokenResponse = {
      draft: await draftToDto(container, draft),
      token: draft.token,
    };
    return reply.status(HTTP_CREATED).send(response);
  });

  // Jeton (QR code) ou code PL-xxxx présenté à la borne
  app.post('/order-drafts/retrieve', async (request) => {
    const draft = await container.drafts.retrieve(retrieveDraftSchema.parse(request.body));
    const response: DraftWithTokenResponse = {
      draft: await draftToDto(container, draft),
      token: draft.token,
      customer: draft.customerId ? await container.auth.profileById(draft.customerId) : null,
    };
    return response;
  });

  app.post('/order-drafts/retrieve-for-account', async (request) => {
    const kiosk = await container.auth.authorizedKiosk(
      kioskLoginSessionId(request) ?? '',
      bearerToken(request),
    );
    const draft = await container.drafts.retrieveForAccount(kiosk);
    return { draft: draft ? await draftToDto(container, draft) : null };
  });

  app.get<{ Params: { id: string } }>('/order-drafts/:id', async (request) => ({
    draft: await draftToDto(
      container,
      await container.drafts.get(request.params.id, draftToken(request)),
    ),
  }));

  app.put<{ Params: { id: string } }>('/order-drafts/:id', async (request) => {
    const { token, loginId } = await authorizeDraft(request, request.params.id);
    const draft = await container.drafts.update(
      request.params.id,
      token,
      updateDraftSchema.parse(request.body),
      loginId,
    );
    return { draft: await draftToDto(container, draft) };
  });

  // Paiement SIMULÉ, réservé à la borne qui a récupéré la commande
  app.post<{ Params: { id: string } }>('/order-drafts/:id/pay', async (request) => {
    const { token, loginId } = await authorizeDraft(request, request.params.id);
    const result = await container.payments.pay(
      request.params.id,
      token,
      payDraftSchema.parse(request.body),
      loginId,
    );
    const response: PayDraftResponse = {
      order: orderToDto(result.order),
      payment: paymentToDto(result.payment),
      ticket: ticketToDto(result.ticket),
    };
    return response;
  });

  app.get('/kitchen/tickets', async () => ({
    tickets: (await container.kitchen.listTickets()).map(ticketToDto),
  }));

  app.post('/chat', async (request) => container.chat.reply(chatRequestSchema.parse(request.body)));
}
