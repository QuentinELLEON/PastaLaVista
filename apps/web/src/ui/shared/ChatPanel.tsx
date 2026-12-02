import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatReplyDto, ChatSuggestionDto, OrderLineInput } from '@pastalavista/shared';
import { dietaryIssue } from '../../domain/catalog/dietary';
import { chatApi } from '../../services/api';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';
import { Icon } from './Icon';
import { SuggestionCard } from './SuggestionCard';

interface Message {
  id: number;
  from: 'bot' | 'me';
  text: string;
  suggestions?: ChatSuggestionDto[];
}

interface Props {
  onAddSuggestion: (lines: OrderLineInput[], onAdded: () => void) => void;
  onModifySuggestion: (lines: OrderLineInput[]) => void;
  onShowMenu: () => void;
  onCallStaff: () => void;
}

/** Chatbot de prise de commande : réponses du serveur, limitées au catalogue réel. */
export function ChatPanel({ onAddSuggestion, onModifySuggestion, onShowMenu, onCallStaff }: Props) {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 0, from: 'bot', text: t('chat.welcome') },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, busy]);

  function append(message: Omit<Message, 'id'>) {
    setMessages((previous) => [...previous, { ...message, id: nextId.current++ }]);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    append({ from: 'me', text });
    setBusy(true);
    try {
      const reply: ChatReplyDto = await chatApi.reply(text, state.language);
      append({ from: 'bot', text: reply.text, suggestions: reply.suggestions });
      if (reply.callStaff) onCallStaff();
    } catch {
      append({ from: 'bot', text: t('chat.error') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="p-chat">
        <div className="chat" role="log" aria-label={t('chat.messages')} aria-live="polite">
          {messages.map((message) => {
            const suggestions = message.suggestions?.filter(({ lines }) =>
              lines.every((line) => !dietaryIssue(line, catalog.byId, state.dietaryFilters)),
            );
            const allExcluded = !!message.suggestions?.length && suggestions?.length === 0;
            return (
              <div key={message.id} style={{ display: 'contents' }}>
                <p className={`chat__bubble chat__bubble--${message.from}`}>
                  {allExcluded ? t('diet.noChatMatch') : message.text}
                </p>
                {suggestions?.map((suggestion) => (
                  <SuggestionCard
                    key={suggestion.id}
                    suggestion={suggestion}
                    onAdd={() =>
                      onAddSuggestion(suggestion.lines, () =>
                        append({ from: 'bot', text: t('chat.added') }),
                      )
                    }
                    onModify={() => onModifySuggestion(suggestion.lines)}
                  />
                ))}
              </div>
            );
          })}
          {busy ? (
            <p className="chat__bubble chat__bubble--bot" role="status">
              {t('chat.thinking')}
            </p>
          ) : null}
          <div ref={endRef} />
        </div>
      </div>
      <div className="chips">
        <button type="button" className="chip" onClick={onShowMenu}>
          {t('chat.showMenu')}
        </button>
        <button type="button" className="chip" onClick={onCallStaff}>
          {t('chat.callStaff')}
        </button>
      </div>
      <form className="chat-input" onSubmit={send}>
        <label htmlFor="chat-message" className="sr-only">
          {t('chat.placeholder')}
        </label>
        <input
          id="chat-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('chat.placeholder')}
          autoComplete="off"
        />
        <Button
          type="submit"
          variant="primary"
          aria-label={t('chat.send')}
          disabled={busy}
          style={{ width: 52, padding: 0 }}
        >
          <Icon name="send" size={24} strokeWidth={4} />
        </Button>
      </form>
    </>
  );
}
