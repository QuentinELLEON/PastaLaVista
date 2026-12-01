export const DEFAULT_API_URL = 'http://localhost:3001';

/**
 * Le navigateur n'autorise les requêtes que vers l'application et son API. Indispensable à la
 * détection de présence : MediaPipe envoie sinon des mesures d'utilisation à Google.
 */
export function connectPolicy(apiUrl: string): string {
  return `connect-src 'self' blob: data: ${new URL(apiUrl).origin}`;
}
