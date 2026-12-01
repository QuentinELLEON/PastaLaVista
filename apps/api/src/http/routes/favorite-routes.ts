import type { FastifyInstance, FastifyRequest } from 'fastify';
import { setFavoriteSchema } from '@pastalavista/shared';
import type { Container } from '../../composition-root';
import { bearerToken, kioskLoginSessionId } from '../helpers';

export function favoriteRoutes(app: FastifyInstance, container: Container): void {
  async function customerId(request: FastifyRequest): Promise<string> {
    const loginId = kioskLoginSessionId(request);
    const token = bearerToken(request);
    if (loginId) return (await container.auth.authorizedKiosk(loginId, token)).customerId;
    return container.auth.authenticatedCustomerId(token);
  }

  app.get('/favorites', async (request) => ({
    favorites: await container.favorites.list(await customerId(request)),
  }));
  app.put('/favorites', async (request) => ({
    favorites: await container.favorites.set(
      await customerId(request),
      setFavoriteSchema.parse(request.body),
    ),
  }));
}
