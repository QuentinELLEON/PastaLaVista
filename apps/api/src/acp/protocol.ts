import { z } from 'zod';
import { LOCALES, MAX_CHAT_MESSAGE_LENGTH } from '@pastalavista/shared';

/*
 * Sous-ensemble d'ACP (Agent Communication Protocol), d'après sa spécification OpenAPI :
 * découverte de l'agent et exécutions synchrones seulement.
 */

export const AGENT_NAME = 'pastalavista-assistant';

export const AGENT_MANIFEST = {
  name: AGENT_NAME,
  description:
    'Assistant de commande d’une chaîne de pâtes fictive : menu, allergènes, régimes, calories, ' +
    'paiement et préparation d’une commande à terminer à la borne. Langue : en-tête Accept-Language.',
  input_content_types: ['text/plain'],
  output_content_types: ['text/plain', 'application/json'],
  metadata: { programming_language: 'TypeScript', natural_languages: [...LOCALES] },
};

export type AcpErrorCode = 'server_error' | 'invalid_input' | 'not_found';

export class AcpError extends Error {
  constructor(
    readonly status: number,
    readonly code: AcpErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AcpError';
  }
}

const invalid = (message: string) => new AcpError(400, 'invalid_input', message);

const messagePartSchema = z.object({
  content_type: z.string().default('text/plain'),
  content: z.string().optional(),
  content_url: z.string().optional(),
  content_encoding: z.enum(['plain', 'base64']).default('plain'),
});

const messageSchema = z.object({
  role: z.string().regex(/^(user|agent(\/[a-zA-Z0-9_-]+)?)$/),
  parts: z.array(messagePartSchema).min(1),
});

export const runCreateSchema = z.object({
  agent_name: z.string().min(1),
  session_id: z.uuid().optional(),
  session: z.unknown().optional(),
  input: z.array(messageSchema).min(1),
  mode: z.enum(['sync', 'async', 'stream']).default('sync'),
});
export type RunCreate = z.infer<typeof runCreateSchema>;

/** Refuse explicitement ce qui n'est pas pris en charge, puis rend le texte du dernier message. */
export function readUserText({ agent_name, mode, session, input }: RunCreate): string {
  if (agent_name !== AGENT_NAME) throw new AcpError(404, 'not_found', 'Agent inconnu.');
  if (mode !== 'sync') throw invalid(`Mode « ${mode} » non pris en charge : seul « sync » l’est.`);
  if (session !== undefined) {
    throw invalid('Le champ « session » n’est pas pris en charge : utiliser « session_id ».');
  }
  const message = input.findLast(({ role }) => role === 'user');
  if (!message) throw invalid('Aucun message de rôle « user ».');
  const texts = message.parts.map(({ content_type, content, content_encoding }) => {
    const isText = content_type.startsWith('text/plain') && content_encoding === 'plain';
    if (!isText || content === undefined) {
      throw invalid('Seules les parties « text/plain » avec leur contenu sont prises en charge.');
    }
    return content;
  });
  const text = texts.join('\n').trim();
  if (!text || text.length > MAX_CHAT_MESSAGE_LENGTH) {
    throw invalid(`Le message doit compter de 1 à ${MAX_CHAT_MESSAGE_LENGTH} caractères.`);
  }
  return text;
}
