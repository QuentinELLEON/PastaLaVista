import type { ChatSuggestionDto } from '@pastalavista/shared';

/** Ce que l'assistant retient d'une conversation : aucun message. */
export interface Conversation {
  /** Dernières propositions, pour comprendre « la première ». */
  suggestions: ChatSuggestionDto[];
  draft?: { id: string; token: string };
}

export interface ConversationStore {
  /** La conversation si elle est encore valide. */
  get(id: string): Promise<Conversation | null>;
  /**
   * Enregistre et renvoie l'identifiant. Un identifiant inconnu ou expiré n'est repris que si
   * `adopt` le demande : sinon le serveur en tire un nouveau.
   */
  save(id: string | undefined, conversation: Conversation, adopt?: boolean): Promise<string>;
}
