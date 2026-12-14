import type { Conversation, ConversationStore } from '../../domain/ports/conversation-store';
import type { Clock, IdGenerator } from '../../domain/ports/system';

export interface ConversationLimits {
  /** Délai glissant sans message avant oubli. */
  ttlMinutes: number;
  /** Au-delà, la conversation la plus ancienne est oubliée. */
  maxCount: number;
}

export const CONVERSATION_LIMITS: ConversationLimits = { ttlMinutes: 10, maxCount: 500 };

const MS_PER_MINUTE = 60_000;

interface Entry {
  conversation: Conversation;
  expiresAt: number;
}

/** En mémoire vive uniquement : tout est perdu à l'arrêt du serveur, et c'est voulu. */
export class MemoryConversationStore implements ConversationStore {
  // L'ordre d'insertion suit le dernier usage : les plus anciennes sont en tête
  private readonly entries = new Map<string, Entry>();

  constructor(
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly limits: ConversationLimits = CONVERSATION_LIMITS,
  ) {}

  get(id: string): Promise<Conversation | null> {
    this.purge();
    const entry = this.entries.get(id);
    return Promise.resolve(entry ? structuredClone(entry.conversation) : null);
  }

  save(id: string | undefined, conversation: Conversation, adopt = false): Promise<string> {
    this.purge();
    const known = id !== undefined && (adopt || this.entries.has(id));
    const key = known ? id : this.ids.newToken();
    this.entries.delete(key);
    this.entries.set(key, {
      conversation: structuredClone(conversation),
      expiresAt: this.clock.now().getTime() + this.limits.ttlMinutes * MS_PER_MINUTE,
    });
    for (const oldest of this.entries.keys()) {
      if (this.entries.size <= this.limits.maxCount) break;
      this.entries.delete(oldest);
    }
    return Promise.resolve(key);
  }

  private purge(): void {
    const now = this.clock.now().getTime();
    for (const [key, { expiresAt }] of this.entries) {
      if (expiresAt > now) break;
      this.entries.delete(key);
    }
  }
}
