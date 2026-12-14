import type { Locale } from '@pastalavista/shared';
import type { InteractionDetail, InteractionEvent } from '../../sensing/interaction/events';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { actionReferenceMs } from '../../usermodel/klm/reference';

/*
 * Sessions SIMULÉES, à graine fixe : des lois de délais et des fréquences d'erreurs que nous avons
 * choisies. Elles ne décrivent aucun client réel.
 */

export interface SimulatedSession {
  name: string;
  language: Locale;
  /** Étiquette écrite par nous : ce client aurait-il besoin d'aide ? */
  needsHelp: boolean;
  events: InteractionEvent[];
}

const ERRORS = {
  back: { type: 'back', origin: 'button' },
  missedTap: { type: 'missedTap' },
  repeatedTap: { type: 'repeatedTap', count: 3, spanMs: 600, x: 0, y: 0, onDisabled: false },
  disabledTap: { type: 'disabledTap', target: 'Suivant', condition: 'sauce' },
  scrollReversal: { type: 'scrollReversal', distancePx: 200 },
  quickRemove: { type: 'quickRemove', itemId: 'top-poulet', afterMs: 3000 },
  codeRejected: { type: 'codeRejected', reason: 'format' },
} satisfies Record<string, InteractionDetail>;
type ErrorKind = keyof typeof ERRORS;

export interface Profile {
  name: string;
  needsHelp: boolean;
  language: Locale;
  /** Bornes du rapport délai / référence KLM. */
  ratio: readonly [number, number];
  /** Probabilité de chaque accroc après un appui. */
  errors: Partial<Record<ErrorKind, number>>;
}

const profile = (
  name: string,
  needsHelp: boolean,
  ratio: readonly [number, number],
  errors: Profile['errors'] = {},
  language: Locale = 'fr',
): Profile => ({ name, needsHelp, ratio, errors, language });

export const TRAINING_PROFILES: readonly Profile[] = [
  profile('aisé', false, [0.7, 1.3], { back: 0.03 }),
  profile('lecteur', false, [1.3, 2], { back: 0.05, scrollReversal: 0.08 }),
  profile('lent sans erreur', false, [2.2, 4]),
  profile('pressé', false, [0.3, 0.7], { missedTap: 0.08 }),
  profile('étranger à l’aise', false, [0.9, 1.8], { back: 0.04 }, 'ru'),
  profile('en difficulté', true, [1.5, 4], {
    back: 0.2,
    missedTap: 0.15,
    repeatedTap: 0.1,
    disabledTap: 0.12,
    scrollReversal: 0.15,
    quickRemove: 0.08,
    codeRejected: 0.04,
  }),
  profile('perdu mais rapide', true, [0.8, 1.6], {
    back: 0.3,
    disabledTap: 0.15,
    missedTap: 0.1,
  }),
];

/** Autres paramètres que l'apprentissage : on n'évalue pas sur les mêmes lois. */
export const EVALUATION_PROFILES: readonly Profile[] = [
  profile('aisé', false, [0.6, 1.5], { back: 0.06, missedTap: 0.03 }),
  profile('curieux', false, [1.2, 2.6], { back: 0.1, scrollReversal: 0.15 }),
  profile('lent sans erreur', false, [2.5, 5]),
  profile('étranger à l’aise', false, [1, 2.4], { back: 0.06 }, 'en'),
  profile('hésitant', true, [1.8, 3.5], { back: 0.12, scrollReversal: 0.2, disabledTap: 0.08 }),
  profile('maladroit', true, [1, 2], { missedTap: 0.25, repeatedTap: 0.2 }),
  profile('perdu', true, [2, 5], { back: 0.25, disabledTap: 0.2, codeRejected: 0.05 }, 'ru'),
];

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

const SCREENS = ['menu', 'compose', 'compose:toppings', 'compose:review', 'pay'];
const ACTIONS_PER_SCREEN = 3;

/** Trace d'un parcours de borne : des appuis, des accrocs et les changements d'écran. */
export function simulateSession(source: Profile, random: () => number): SimulatedSession {
  const events: InteractionEvent[] = [];
  let at = 0;
  for (const screenId of SCREENS) {
    const enteredAt = at;
    for (let action = 0; action < ACTIONS_PER_SCREEN; action += 1) {
      const [low, high] = source.ratio;
      const ratio = low + random() * (high - low);
      at += Math.round(ratio * actionReferenceMs(screenId, THRESHOLDS.klmScreens));
      events.push({ type: 'tap', screenId, at });
      for (const [kind, probability] of Object.entries(source.errors)) {
        if (random() < probability) events.push({ ...ERRORS[kind as ErrorKind], screenId, at });
      }
    }
    events.push({ type: 'screenDwell', dwellMs: at - enteredAt, screenId, at });
  }
  const { name, needsHelp, language } = source;
  return { name, needsHelp, language, events };
}

export function simulateSessions(
  profiles: readonly Profile[],
  perProfile: number,
  seed: number,
): SimulatedSession[] {
  const random = seededRandom(seed);
  return profiles.flatMap((source) =>
    Array.from({ length: perProfile }, () => simulateSession(source, random)),
  );
}
