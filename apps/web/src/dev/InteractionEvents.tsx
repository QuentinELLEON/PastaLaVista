import { useSyncExternalStore } from 'react';
import type { InteractionEvent } from '../sensing/interaction/events';
import { useInteractionRecorder } from '../sensing/interaction/InteractionContext';
import type { InteractionRecorder } from '../sensing/interaction/interactionRecorder';

const SHOWN_EVENTS = 15;

function details(event: InteractionEvent): string {
  return Object.entries(event)
    .filter(([key]) => !['type', 'screenId', 'at'].includes(key))
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(' ');
}

function EventList({ recorder }: { recorder: InteractionRecorder }) {
  const events = useSyncExternalStore((listener) => recorder.subscribe(listener), recorder.events);
  const counts = new Map<string, number>();
  events.forEach((event) => counts.set(event.type, (counts.get(event.type) ?? 0) + 1));
  return (
    <details>
      <summary>Événements d’interaction ({events.length})</summary>
      <p>{[...counts].map(([type, count]) => `${type} ${count}`).join(' · ') || '—'}</p>
      <ol reversed>
        {events
          .slice(-SHOWN_EVENTS)
          .reverse()
          .map((event, index) => (
            <li key={`${event.at}-${index}`}>
              <b>{event.type}</b> [{event.screenId}] {details(event)}
            </li>
          ))}
      </ol>
    </details>
  );
}

/** Journal de la session, pour vérifier ce qui est capté (outil de développement). */
export function InteractionEvents() {
  const recorder = useInteractionRecorder();
  return recorder ? <EventList recorder={recorder} /> : null;
}
