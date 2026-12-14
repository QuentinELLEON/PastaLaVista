import type { SignalCollector } from '../../adaptation/context/signalCollector';
import type { InteractionEvent } from '../../sensing/interaction/events';
import type { SimulatedSession } from './simulatedSessions';

/**
 * Fait passer une trace dans le collecteur, comme dans l'application : le changement d'écran est
 * signalé au départ, pour que le premier délai de l'écran suivant soit bien mesuré. `onEvent`
 * règle l'horloge et renvoie ce qu'il faut faire une fois l'événement observé.
 */
export function playSession(
  session: SimulatedSession,
  collector: SignalCollector,
  onEvent: (event: InteractionEvent) => () => void,
): void {
  const first = session.events[0];
  if (first) collector.enterScreen(first.screenId);
  session.events.forEach((event, index) => {
    const after = onEvent(event);
    collector.observe([event]);
    if (event.type === 'screenDwell') {
      const next = session.events[index + 1];
      if (next) collector.enterScreen(next.screenId);
    }
    after();
  });
}
