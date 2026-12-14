import { uiConfigSchema, type UiConfig } from '@pastalavista/shared';
import type { Context } from '../../context/types';
import { addedSettings, lockedSettings, withSettings } from './freeSettings';

export type Validation = { ok: true; config: UiConfig } | { ok: false; reason: string };

/** Forme comparable, indépendante de l'ordre des clés. */
const canonical = (value: unknown) =>
  JSON.stringify(value, (_key, part: unknown) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => a.localeCompare(b)))
      : part,
  );

/** Garde-fou appliqué avant tout affichage, quelle que soit l'origine de la proposition. */
export function validateGenerated(
  candidate: unknown,
  baseline: UiConfig,
  context: Context,
): Validation {
  const parsed = uiConfigSchema.safeParse(candidate);
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path.join('.') || 'forme';
    return { ok: false, reason: `schéma : ${where}` };
  }
  const config: UiConfig = parsed.data;
  const added = addedSettings(baseline, config);
  const locked = lockedSettings(context);
  const forbidden = added.find((name) => locked.has(name));
  if (forbidden) return { ok: false, reason: `réglage tranché par le client : ${forbidden}` };
  // Tout le reste est exactement l'IHM des règles : ni paiement, ni parcours, ni aide retirée
  return canonical(config) === canonical(withSettings(baseline, added))
    ? { ok: true, config }
    : { ok: false, reason: 'changement hors des réglages libres' };
}
