import type { ChatReplyDto, Locale } from '@pastalavista/shared';
import type { ChatEngine, Clock, IdGenerator } from '../domain/ports/system';
import { AGENT_NAME, readUserText, type RunCreate } from './protocol';

/** Préfixe : un client ACP ne peut pas reprendre une conversation de l'application web. */
const SESSION_PREFIX = 'acp:';

/** Partie JSON de la réponse : seulement ce qu'un programme peut exploiter. */
function structuredContent({ intent, suggestions, settings, draft, callStaff }: ChatReplyDto) {
  if (!suggestions.length && !settings && !draft && !callStaff) return null;
  return {
    intent,
    suggestions,
    ...(settings ? { settings } : {}),
    ...(draft ? { draft } : {}),
    ...(callStaff ? { callStaff } : {}),
  };
}

/** L'assistant exposé comme agent ACP. */
export class AcpAgent {
  constructor(
    private readonly chat: ChatEngine,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async run(request: RunCreate, locale: Locale) {
    const message = readUserText(request);
    const sessionId = request.session_id ?? this.ids.newId();
    const createdAt = this.clock.now().toISOString();
    // Un client ACP n'a pas de panier : l'assistant tient sa commande dans un brouillon
    const reply = await this.chat.reply(
      { message, locale, conversationId: `${SESSION_PREFIX}${sessionId}`, keepDraft: true },
      { adoptConversationId: true },
    );
    const finishedAt = this.clock.now().toISOString();
    const data = structuredContent(reply);
    return {
      agent_name: AGENT_NAME,
      session_id: sessionId,
      run_id: this.ids.newId(),
      status: 'completed' as const,
      output: [
        {
          role: `agent/${AGENT_NAME}`,
          parts: [
            { content_type: 'text/plain', content: reply.text },
            ...(data ? [{ content_type: 'application/json', content: JSON.stringify(data) }] : []),
          ],
          created_at: createdAt,
          completed_at: finishedAt,
        },
      ],
      created_at: createdAt,
      finished_at: finishedAt,
    };
  }
}
