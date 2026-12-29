import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  localhostAllowedOrigins,
  originValidationResponse,
} from '@modelcontextprotocol/server';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Container } from '../../composition-root';
import { createMcpServer } from '../../mcp/server';

export const MCP_PATH = '/mcp';

/** Requête Fastify au format web attendu par le SDK (le corps JSON est déjà analysé). */
function toWebRequest(request: FastifyRequest): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    // La longueur d'origine ne vaut plus pour le corps re-sérialisé
    if (value === undefined || name === 'content-length') continue;
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  return new Request(`http://${request.headers.host ?? 'localhost'}${request.url}`, {
    method: request.method,
    headers,
    ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
  });
}

/**
 * Point d'accès MCP (Streamable HTTP), sans état. Sans authentification : seuls les appels
 * adressés à la machine locale sont acceptés (protection contre le « DNS rebinding »).
 */
export function mcpRoutes(app: FastifyInstance, container: Container): void {
  const handler = createMcpHandler(() =>
    createMcpServer(container, (error) => app.log.error({ err: error }, 'erreur d’outil MCP')),
  );
  app.addHook('onClose', () => handler.close());

  app.route({
    method: ['GET', 'POST', 'DELETE'],
    url: MCP_PATH,
    handler: async (request, reply) => {
      const webRequest = toWebRequest(request);
      const response =
        hostHeaderValidationResponse(webRequest, localhostAllowedHostnames()) ??
        originValidationResponse(webRequest, localhostAllowedOrigins()) ??
        (await handler.fetch(webRequest));
      void reply.status(response.status);
      response.headers.forEach((value, name) => void reply.header(name, value));
      return reply.send(
        response.body ? Readable.fromWeb(response.body as ReadableStream) : undefined,
      );
    },
  });
}
