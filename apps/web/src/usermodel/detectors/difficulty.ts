import type { InteractionEvent } from '../../sensing/interaction/events';

/** Problème précis observé : chacun appelle une réponse différente, sans changer de mode. */
export type DifficultyKind =
  'repeated-tap' | 'disabled-element' | 'hesitant-scroll' | 'add-remove' | 'rejected-code';

export interface Difficulty {
  kind: DifficultyKind;
  /** Condition qui manque, déclarée par l'élément inactif ; null pour les autres difficultés. */
  condition: string | null;
  /** Endroit touché (appuis répétés), pour le retour visuel. */
  point: { x: number; y: number } | null;
  at: number;
}

export interface DifficultyThresholds {
  repeatedTapCount: number;
  repeatedTapSpanMs: number;
  disabledTapCount: number;
  scrollReversalCount: number;
  scrollReversalMinPx: number;
  scrollWindowMs: number;
  quickRemoveCount: number;
  rejectedCodeCount: number;
}

type Latest<T extends InteractionEvent['type']> = Extract<InteractionEvent, { type: T }>;

const found = (
  kind: DifficultyKind,
  at: number,
  details: Partial<Pick<Difficulty, 'condition' | 'point'>> = {},
): Difficulty => ({ kind, at, condition: null, point: null, ...details });

/** Événements depuis l'arrivée sur l'écran courant (chaque départ est noté par `screenDwell`). */
function currentVisit(events: readonly InteractionEvent[]): readonly InteractionEvent[] {
  const lastDeparture = events.map((event) => event.type).lastIndexOf('screenDwell');
  return events.slice(lastDeparture + 1);
}

function fromRepeatedTap(
  last: Latest<'repeatedTap'>,
  thresholds: DifficultyThresholds,
): Difficulty | null {
  // Sur un élément inactif, c'est la condition manquante qu'il faut expliquer
  if (last.onDisabled || last.count < thresholds.repeatedTapCount) return null;
  if (last.spanMs > thresholds.repeatedTapSpanMs) return null;
  return found('repeated-tap', last.at, { point: { x: last.x, y: last.y } });
}

function fromDisabledTap(
  last: Latest<'disabledTap'>,
  visit: readonly InteractionEvent[],
  thresholds: DifficultyThresholds,
): Difficulty | null {
  // Sans condition déclarée (bouton occupé, par exemple), il n'y a rien d'utile à expliquer
  if (!last.condition) return null;
  const same = visit.filter(
    (event) => event.type === 'disabledTap' && event.condition === last.condition,
  );
  if (same.length < thresholds.disabledTapCount) return null;
  return found('disabled-element', last.at, { condition: last.condition });
}

/** Allers-retours rapprochés sans rien toucher : le client cherche quelque chose. */
function fromScroll(
  last: Latest<'scrollReversal'>,
  visit: readonly InteractionEvent[],
  thresholds: DifficultyThresholds,
): Difficulty | null {
  if (last.distancePx < thresholds.scrollReversalMinPx) return null;
  const lastChoice = visit.map((event) => event.type).lastIndexOf('tap');
  const reversals = visit
    .slice(lastChoice + 1)
    .filter(
      (event) =>
        event.type === 'scrollReversal' &&
        event.distancePx >= thresholds.scrollReversalMinPx &&
        last.at - event.at <= thresholds.scrollWindowMs,
    );
  if (reversals.length < thresholds.scrollReversalCount) return null;
  return found('hesitant-scroll', last.at);
}

/**
 * Pure : dit si le DERNIER événement fait franchir un seuil. Seul un fait nouveau peut donc
 * déclencher une aide ; le journal ancien ne la ressuscite pas. La lenteur n'entre jamais ici.
 */
export function detectDifficulty(
  events: readonly InteractionEvent[],
  thresholds: DifficultyThresholds,
): Difficulty | null {
  const last = events.at(-1);
  if (!last) return null;
  const visit = currentVisit(events);
  const countIn = (log: readonly InteractionEvent[], type: InteractionEvent['type']) =>
    log.filter((event) => event.type === type).length;

  switch (last.type) {
    case 'repeatedTap':
      return fromRepeatedTap(last, thresholds);
    case 'disabledTap':
      return fromDisabledTap(last, visit, thresholds);
    case 'scrollReversal':
      return fromScroll(last, visit, thresholds);
    case 'quickRemove':
      // Les ajouts et retraits se suivent d'une étape de composition à l'autre : toute la session
      return countIn(events, 'quickRemove') >= thresholds.quickRemoveCount
        ? found('add-remove', last.at)
        : null;
    case 'codeRejected':
      return countIn(visit, 'codeRejected') >= thresholds.rejectedCodeCount
        ? found('rejected-code', last.at)
        : null;
    default:
      return null;
  }
}
