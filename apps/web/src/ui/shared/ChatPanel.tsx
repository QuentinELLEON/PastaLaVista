import { PinoAssistant } from './PinoAssistant';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatReplyDto, ChatSuggestionDto, OrderLineInput } from '@pastalavista/shared';
import { dietaryIssue } from '../../domain/catalog/dietary';
import { chatApi } from '../../services/api';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';
import {
  acceptedRequest,
  pendingAdjustment,
  settingNames,
  type Adjustment,
} from './chatAdjustment';
import { ChatRemovalCard, type Removal } from './ChatRemovalCard';
import { ChatSettingsCard } from './ChatSettingsCard';
import { Icon } from './Icon';
import { SuggestionCard } from './SuggestionCard';

interface Message {
  id: number;
  from: 'bot' | 'me';
  text: string;
  suggestions?: ChatSuggestionDto[];
  adjustment?: Adjustment;
  removal?: Removal;
}

interface Props {
  onAddSuggestion: (lines: OrderLineInput[], onAdded: () => void) => void;
  onModifySuggestion: (lines: OrderLineInput[]) => void;
  onShowMenu: () => void;
  onCallStaff: () => void;
}

/**
 * Chatbot de prise de commande : réponses du serveur, limitées au catalogue réel. L'assistant ne
 * touche pas l'écran : c'est ici qu'une demande est appliquée, ou un besoin deviné proposé.
 */
export function ChatPanel({ onAddSuggestion, onModifySuggestion, onShowMenu, onCallStaff }: Props) {
  const { state, dispatch, t } = useSession();
  const catalog = useCatalog();
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 0, from: 'bot', text: t('chat.welcome') },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  // Vit autant que les messages affichés : le serveur comprend alors « la première »
  const conversationId = useRef<string>(undefined);

  useEffect(() => {
    if (messages.length > 1 || busy) endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, busy]);

  function append(message: Omit<Message, 'id'>) {
    setMessages((previous) => [...previous, { ...message, id: nextId.current++ }]);
  }

  function botMessage(reply: ChatReplyDto): Omit<Message, 'id'> {
    const message: Omit<Message, 'id'> = {
      from: 'bot',
      text: reply.text,
      suggestions: reply.suggestions,
    };
    if (reply.remove) {
      const { productIds } = reply.remove;
      const lines = state.cart.filter((line) => productIds.includes(line.productId));
      return lines.length
        ? { ...message, removal: { lineIds: lines.map(({ id }) => id), done: false } }
        : { ...message, text: t('chat.removal.none') };
    }
    if (!reply.settings) return message;
    const adjustment = pendingAdjustment(reply.settings, state);
    if (!adjustment) {
      return reply.intent === 'adjust-display'
        ? { ...message, text: t('chat.settings.kept') }
        : message;
    }
    if (adjustment.status === 'applied') {
      dispatch({
        type: 'applyDisplaySettings',
        request: { settings: adjustment.settings, origin: 'explicit' },
      });
    }
    return { ...message, adjustment };
  }

  /** Accepter, refuser ou annuler : la session change, et la carte le dit. */
  function settle(id: number, { settings }: Adjustment, status: Adjustment['status']) {
    if (status === 'applied') {
      dispatch({ type: 'applyDisplaySettings', request: acceptedRequest(settings, state) });
    } else {
      const type = status === 'refused' ? 'refuseDisplaySettings' : 'cancelDisplaySettings';
      dispatch({ type, settings: settingNames(settings) });
    }
    setMessages((previous) =>
      previous.map((m) => (m.id === id ? { ...m, adjustment: { settings, status } } : m)),
    );
  }

  function remove(id: number, lineIds: string[]) {
    for (const lineId of lineIds) dispatch({ type: 'setLineQuantity', lineId, quantity: 0 });
    setMessages((previous) =>
      previous.map((m) => (m.id === id ? { ...m, removal: { lineIds, done: true } } : m)),
    );
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    append({ from: 'me', text });
    setBusy(true);
    try {
      const reply = await chatApi.reply(text, state.language, conversationId.current);
      conversationId.current = reply.conversationId ?? conversationId.current;
      append(botMessage(reply));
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
            const { adjustment, removal } = message;
            return (
              <div key={message.id} style={{ display: 'contents' }}>
                <p className={`chat__bubble chat__bubble--${message.from}`}>
                  {message.id === 0 ? <PinoAssistant pose="help" /> : null}
                  {allExcluded ? t('diet.noChatMatch') : message.text}
                </p>
                {adjustment ? (
                  <ChatSettingsCard
                    adjustment={adjustment}
                    onAccept={() => settle(message.id, adjustment, 'applied')}
                    onRefuse={() => settle(message.id, adjustment, 'refused')}
                    onCancel={() => settle(message.id, adjustment, 'cancelled')}
                  />
                ) : null}
                {removal ? (
                  <ChatRemovalCard
                    removal={removal}
                    onConfirm={(lineIds) => remove(message.id, lineIds)}
                  />
                ) : null}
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
