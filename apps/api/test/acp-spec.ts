import { z } from 'zod';

/** Schémas transcrits de la spécification OpenAPI d'ACP (docs/spec/openapi.yaml). */

const agentName = z
  .string()
  .max(63)
  .regex(/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/);
const timestamp = z.iso.datetime({ offset: true });

export const acpError = z.strictObject({
  code: z.enum(['server_error', 'invalid_input', 'not_found']),
  message: z.string(),
  data: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const agentManifest = z.strictObject({
  name: agentName,
  description: z.string(),
  input_content_types: z.array(z.string()).min(1),
  output_content_types: z.array(z.string()).min(1),
  metadata: z.strictObject({
    programming_language: z.string(),
    natural_languages: z.array(z.string()),
  }),
});

export const agentsList = z.strictObject({ agents: z.array(agentManifest) });

const messagePart = z.strictObject({ content_type: z.string(), content: z.string() });

const message = z.strictObject({
  role: z.string().regex(/^(user|agent(\/[a-zA-Z0-9_-]+)?)$/),
  parts: z.array(messagePart).min(1),
  created_at: timestamp,
  completed_at: timestamp,
});

export const run = z.strictObject({
  agent_name: agentName,
  session_id: z.uuid(),
  run_id: z.uuid(),
  status: z.enum([
    'created',
    'in-progress',
    'awaiting',
    'cancelling',
    'cancelled',
    'completed',
    'failed',
  ]),
  output: z.array(message),
  created_at: timestamp,
  finished_at: timestamp,
});
