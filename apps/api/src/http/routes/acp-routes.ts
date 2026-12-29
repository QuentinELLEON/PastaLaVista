import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z, ZodError } from 'zod';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@pastalavista/shared';
import { AcpError, AGENT_MANIFEST, AGENT_NAME, runCreateSchema } from '../../acp/protocol';
import type { Container } from '../../composition-root';

export const ACP_PREFIX = '/acp';

const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(1000).default(10),
  offset: z.coerce.number().int().min(0).default(0),
});

/** Première langue prise en charge de l'en-tête, par préférence décroissante. */
export function preferredLocale(header: string | undefined): Locale {
  const wanted = (header ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().toLowerCase().split(';');
      const quality = params.find((p) => p.trim().startsWith('q='))?.split('=')[1];
      return { language: tag.split('-')[0], quality: Number(quality ?? 1) };
    })
    .sort((a, b) => b.quality - a.quality);
  const found = wanted.find(({ language }) => LOCALES.includes(language as Locale));
  return (found?.language as Locale | undefined) ?? DEFAULT_LOCALE;
}

/** Format d'erreur d'ACP, différent de celui de l'API REST. */
function handleAcpError(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AcpError) {
    return reply.status(error.status).send({ code: error.code, message: error.message });
  }
  if (error instanceof ZodError) {
    const body = { code: 'invalid_input', message: 'Données invalides.' };
    return reply.status(400).send({ ...body, data: { issues: error.issues } });
  }
  if (error.statusCode && error.statusCode < 500) {
    return reply.status(error.statusCode).send({
      code: 'invalid_input',
      message: 'Requête invalide.',
    });
  }
  request.log.error({ err: error }, 'erreur non gérée');
  return reply.status(500).send({ code: 'server_error', message: 'Erreur interne du serveur.' });
}

export function acpRoutes(app: FastifyInstance, container: Container): void {
  app.setErrorHandler(handleAcpError);
  app.setNotFoundHandler(() => {
    throw new AcpError(404, 'not_found', 'Route ACP inconnue.');
  });

  app.get('/agents', async (request) => {
    const { limit, offset } = pageSchema.parse(request.query);
    return { agents: [AGENT_MANIFEST].slice(offset, offset + limit) };
  });

  app.get<{ Params: { name: string } }>('/agents/:name', async (request) => {
    if (request.params.name !== AGENT_NAME) {
      throw new AcpError(404, 'not_found', 'Agent inconnu.');
    }
    return AGENT_MANIFEST;
  });

  app.post('/runs', async (request) =>
    container.acp.run(
      runCreateSchema.parse(request.body),
      preferredLocale(request.headers['accept-language']),
    ),
  );
}
