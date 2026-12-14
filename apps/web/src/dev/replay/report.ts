import { TRAINING_SEED } from './training';
import { EVALUATION_PROFILES, simulateSessions, type SimulatedSession } from './simulatedSessions';
import { AI_CHAIN, RULES_CHAIN, replaySession, type Chain } from './replay';

const SESSIONS_PER_PROFILE = 100;

/** Lot d'évaluation : autres lois et autre graine que l'apprentissage. */
export const evaluationSessions = () =>
  simulateSessions(EVALUATION_PROFILES, SESSIONS_PER_PROFILE, TRAINING_SEED + 1);

export interface ChainSummary {
  needingHelp: number;
  missed: number;
  notNeedingHelp: number;
  wronglyOffered: number;
  /** Médiane des appuis avant l'offre, chez ceux qui en avaient besoin. */
  medianActionsToOffer: number | null;
  medianSecondsToOffer: number | null;
  rejected: number;
  meanDecisionMs: number;
}

function median(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

export function summarize(chain: Chain, sessions: readonly SimulatedSession[]): ChainSummary {
  const results = sessions.map((session) => ({ session, ...replaySession(session, chain) }));
  const needing = results.filter(({ session }) => session.needsHelp);
  const others = results.filter(({ session }) => !session.needsHelp);
  const offered = needing.filter((r) => r.offerAtAction !== null);
  const sum = (pick: (r: (typeof results)[number]) => number) =>
    results.reduce((total, r) => total + pick(r), 0);
  return {
    needingHelp: needing.length,
    missed: needing.length - offered.length,
    notNeedingHelp: others.length,
    wronglyOffered: others.filter((r) => r.offerAtAction !== null).length,
    medianActionsToOffer: median(offered.map((r) => r.offerAtAction as number)),
    medianSecondsToOffer: median(offered.map((r) => r.offerAtSeconds as number)),
    rejected: sum((r) => r.rejected),
    meanDecisionMs: sum((r) => r.decisionMs) / sum((r) => r.decisions),
  };
}

export function formatReport(rules: ChainSummary, ai: ChainSummary): string {
  const row = (label: string, pick: (s: ChainSummary) => string) =>
    `| ${label} | ${pick(rules)} | ${pick(ai)} |`;
  return [
    '| Mesure (sessions simulées) | Règles | IA |',
    '|---|---|---|',
    row('Aides manquées', (s) => `${s.missed} / ${s.needingHelp}`),
    row('Aides proposées à tort', (s) => `${s.wronglyOffered} / ${s.notNeedingHelp}`),
    row('Appuis avant l’offre (médiane)', (s) => String(s.medianActionsToOffer)),
    row('Secondes avant l’offre (médiane)', (s) => String(s.medianSecondsToOffer)),
    row('Propositions d’IHM refusées', (s) => String(s.rejected)),
    row('Temps de décision moyen (ms)', (s) => s.meanDecisionMs.toFixed(3)),
  ].join('\n');
}

export const compareChains = (sessions = evaluationSessions()) => ({
  rules: summarize(RULES_CHAIN, sessions),
  ai: summarize(AI_CHAIN, sessions),
});
