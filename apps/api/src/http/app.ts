import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { DRAFT_TOKEN_HEADER, KIOSK_LOGIN_SESSION_HEADER } from '@pastalavista/shared';
import type { Container } from '../composition-root';
import { handleError, handleNotFound } from './errors';
import { ACP_PREFIX, acpRoutes } from './routes/acp-routes';
import { authRoutes } from './routes/auth-routes';
import { catalogRoutes } from './routes/catalog-routes';
import { favoriteRoutes } from './routes/favorite-routes';
import { mcpRoutes } from './routes/mcp-routes';
import { orderRoutes } from './routes/order-routes';

export const API_PREFIX = '/api/v1';

export interface AppOptions {
  corsOrigins: string[];
  logLevel: string;
}

/**
 * Journalisation sans données personnelles : on ne consigne que la méthode et le MOTIF de route
 * (jamais les paramètres, la requête, les en-têtes ni les corps de message).
 */
export function loggerOptions(level: string) {
  return {
    level,
    serializers: {
      req: (request: { method: string; routeOptions?: { url?: string } }) => ({
        method: request.method,
        route: request.routeOptions?.url ?? 'inconnue',
      }),
    },
  };
}

export async function buildApp(
  container: Container,
  options: AppOptions,
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logLevel === 'silent' ? false : loggerOptions(options.logLevel),
  });

  // PUT est nécessaire pour modifier un brouillon (par défaut, le plugin n'autorise pas ce verbe)
  await app.register(cors, {
    origin: options.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: [
      'content-type',
      'authorization',
      DRAFT_TOKEN_HEADER,
      KIOSK_LOGIN_SESSION_HEADER,
    ],
  });
  app.setErrorHandler(handleError);
  app.setNotFoundHandler(handleNotFound);

  await app.register(
    async (api) => {
      api.get('/health', async () => ({ status: 'ok', time: new Date().toISOString() }));
      catalogRoutes(api, container);
      favoriteRoutes(api, container);
      authRoutes(api, container);
      orderRoutes(api, container);
    },
    { prefix: API_PREFIX },
  );
  // Hors du préfixe REST : protocole et versions gérés par MCP
  mcpRoutes(app, container);
  await app.register(async (acp) => acpRoutes(acp, container), { prefix: ACP_PREFIX });
  return app;
}
