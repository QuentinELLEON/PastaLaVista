import {
  RULE_AXIS_WRITABLE_KEYS,
  ruleSchema,
  type Condition,
  type Rule,
  type RuleValue,
} from '@pastalavista/shared';
import { KEY_RESOLUTIONS, type KeyResolution } from './keyResolutions';
import { THRESHOLDS, resolveThreshold, type Thresholds } from './thresholds.config';

function collectRefs(value: unknown, found: string[]): void {
  if (typeof value !== 'object' || value === null) return;
  if ('threshold' in value && typeof (value as { threshold: unknown }).threshold === 'string') {
    found.push((value as { threshold: string }).threshold);
    return;
  }
  Object.values(value).forEach((child) => collectRefs(child, found));
}

function conditionValues(condition: Condition, out: RuleValue[]): void {
  if ('all' in condition) condition.all.forEach((c) => conditionValues(c, out));
  else if ('any' in condition) condition.any.forEach((c) => conditionValues(c, out));
  else if ('not' in condition) conditionValues(condition.not, out);
  else out.push(condition.value);
}

/** Clés réellement écrites par une règle : « profile », « layout » ou « section.clé ». */
function writtenKeys(rule: Rule): string[] {
  return Object.entries(rule.patch).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? Object.keys(value).map((child) => `${key}.${child}`)
      : [key],
  );
}

/** Deux règles qui écrivent la même clé doivent avoir une résolution déclarée et respectée. */
function conflictProblems(rules: readonly Rule[], resolutions: readonly KeyResolution[]): string[] {
  const writers = new Map<string, Map<string, number>>();
  for (const rule of rules) {
    for (const key of writtenKeys(rule)) {
      const byId = writers.get(key) ?? new Map<string, number>();
      writers.set(key, byId.set(rule.id, rule.priority));
    }
  }
  return [...writers].flatMap(([key, byId]) => {
    if (byId.size < 2) return [];
    const declared = resolutions.find((resolution) => resolution.key === key);
    const ids = [...byId.keys()];
    if (!declared || ids.some((id) => !declared.weakestToStrongest.includes(id))) {
      return [`${key} : écrit par ${ids.join(', ')} sans résolution déclarée`];
    }
    const priorities = declared.weakestToStrongest.flatMap((id) => byId.get(id) ?? []);
    const increasing = priorities.every((value, i) => i === 0 || value > (priorities[i - 1] ?? 0));
    return increasing ? [] : [`${key} : les priorités ne suivent pas la résolution déclarée`];
  });
}

/**
 * Vérifie la cohérence des règles-données : schéma, identifiants uniques, seuils existants,
 * la répartition des pouvoirs (le dispositif décide de la disposition, l'utilisateur ne peut pas
 * écrire dans `layout`) et les conflits entre règles. Renvoie la liste des problèmes (vide = valide).
 */
export function validateRules(
  rules: readonly Rule[],
  thresholds: Thresholds = THRESHOLDS,
  resolutions: readonly KeyResolution[] = KEY_RESOLUTIONS,
): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const rule of rules) {
    const parsed = ruleSchema.safeParse(rule);
    if (!parsed.success) problems.push(`${rule.id} : schéma invalide`);
    if (seen.has(rule.id)) problems.push(`${rule.id} : identifiant en double`);
    seen.add(rule.id);

    const writable = RULE_AXIS_WRITABLE_KEYS[rule.axis];
    for (const key of Object.keys(rule.patch)) {
      if (!(writable as readonly string[]).includes(key)) {
        problems.push(`${rule.id} : l'axe « ${rule.axis} » ne peut pas écrire « ${key} »`);
      }
    }

    const refs: string[] = [];
    const values: RuleValue[] = [];
    conditionValues(rule.when, values);
    values.forEach((value) => collectRefs(value, refs));
    collectRefs(rule.patch, refs);
    for (const ref of refs) {
      try {
        resolveThreshold(ref, thresholds);
      } catch {
        problems.push(`${rule.id} : seuil « ${ref} » introuvable`);
      }
    }
  }
  return [...problems, ...conflictProblems(rules, resolutions)];
}
