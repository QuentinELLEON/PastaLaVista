import type { CallToolResult } from '@modelcontextprotocol/server';
import { DomainError } from '../domain/errors';

function toolError(code: string, message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: { code, message } }) }],
  };
}

/**
 * Exécute un outil et met sa réponse au format MCP. Seules les erreurs métier sont décrites à
 * l'agent ; toute autre erreur reste dans le processus, sans détail interne.
 */
export async function runTool(
  run: () => Promise<Record<string, unknown>>,
  onUnexpected: (error: unknown) => void,
): Promise<CallToolResult> {
  try {
    const data = await run();
    return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data };
  } catch (error) {
    if (error instanceof DomainError) return toolError(error.code, error.message);
    onUnexpected(error);
    return toolError('INTERNAL_ERROR', 'Erreur interne du serveur.');
  }
}
