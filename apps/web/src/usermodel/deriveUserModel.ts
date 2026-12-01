import { DEFAULT_LOCALE, type HelpAnswer, type Locale } from '@pastalavista/shared';
import type { Party } from '../sensing/presence/PresenceSensor';
import { EMPTY_DIETARY_FILTERS, hasDietaryFilters, type DietaryFilters } from '../shared/dietary';
import type { ProductAffinity } from '../shared/affinities';
import { arbitrate } from './arbitration/arbitrate';
import { detectGuidance, type GuidanceObservation } from './detectors/guidance';
import { detectIdentity } from './detectors/identity';
import { detectPace, type PaceThresholds } from './detectors/pace';
import type { ActionDelay } from './detectors/actionTiming';
import { defaultFacet, facet } from './facets/facet';
import type { Facet, FacetName, Guidance, NutritionDisplay, UserModel } from './facets/types';

/** Ce que l'application observe du client pendant la session. */
export interface UserObservations extends GuidanceObservation {
  language: Locale;
  customerId: string | null;
  customerOrderCount: number;
  nutritionChoice?: boolean | null;
  paceAnswer?: HelpAnswer;
  cleanActionDelays?: readonly ActionDelay[];
  dietaryFilters?: DietaryFilters;
  proteinMode?: boolean;
  affinity?: ProductAffinity | null;
  inferredParty?: Party;
  explicitParty?: Exclude<Party, 'unknown'> | null;
}

/** Seuils fournis par la couche d'adaptation, qui les centralise en configuration. */
export interface UserModelConfig {
  regularMinOrders: number;
  guidanceEnterScore: number;
  pace: PaceThresholds;
}

/** La langue de départ n'est pas un choix ; toute autre langue en est un. */
function detectLanguage(language: Locale): Facet<Locale> {
  return language === DEFAULT_LOCALE
    ? defaultFacet(language)
    : facet(language, 'explicit', [`language:${language}`]);
}

function detectNutrition(
  guidance: Facet<Guidance>,
  choice: UserObservations['nutritionChoice'],
  proteinMode: boolean | undefined,
): Facet<NutritionDisplay> {
  return arbitrate<NutritionDisplay>(
    defaultFacet('hidden'),
    guidance.value === 'guided' ? facet('detailed', 'inferred', ['guidance:guided']) : null,
    choice == null ? null : facet(choice ? 'detailed' : 'hidden', 'explicit', ['nutrition:toggle']),
    proteinMode ? facet('protein', 'explicit', ['nutrition:protein']) : null,
  );
}

function resolveParty({ device, inferredParty, explicitParty }: UserObservations): Facet<Party> {
  const fallback = defaultFacet<Party>('unknown');
  if (device !== 'kiosk') return fallback;
  return arbitrate(
    fallback,
    inferredParty && inferredParty !== 'unknown'
      ? facet<Party>(inferredParty, 'inferred', ['presence:stable'])
      : null,
    explicitParty ? facet<Party>(explicitParty, 'explicit', ['presence:choice']) : null,
  );
}

/** Conserve la date d'une dimension tant que sa valeur et sa source ne changent pas. */
function stamp<T>(next: Facet<T>, previous: Facet<T> | undefined, now: number): Facet<T> {
  const unchanged =
    previous !== undefined &&
    previous.source === next.source &&
    JSON.stringify(previous.value) === JSON.stringify(next.value);
  return { ...next, since: unchanged ? previous.since : now };
}

export function deriveUserModel(
  observations: UserObservations,
  config: UserModelConfig,
  previous: UserModel | null,
  now: number,
): UserModel {
  const guidance = detectGuidance(observations, config.guidanceEnterScore);
  const next: UserModel = {
    identity: detectIdentity(
      observations.customerId,
      observations.customerOrderCount,
      config.regularMinOrders,
    ),
    pace:
      observations.device === 'kiosk' &&
      observations.paceAnswer &&
      observations.paceAnswer !== 'none'
        ? facet(observations.paceAnswer === 'accepted' ? 'hurried' : 'free', 'explicit')
        : detectPace(
            observations.device,
            observations.cleanActionDelays,
            config.pace,
            previous?.pace,
          ),
    dietary:
      observations.dietaryFilters && hasDietaryFilters(observations.dietaryFilters)
        ? facet(observations.dietaryFilters, 'explicit')
        : defaultFacet(EMPTY_DIETARY_FILTERS),
    affinities: observations.affinity
      ? facet([observations.affinity], 'inferred', ['section:duration', 'product:choice'])
      : defaultFacet([]),
    party: resolveParty(observations),
    guidance,
    language: detectLanguage(observations.language),
    nutrition: detectNutrition(guidance, observations.nutritionChoice, observations.proteinMode),
  };
  const stamped = (Object.keys(next) as FacetName[]).map((name) => [
    name,
    stamp<unknown>(next[name], previous?.[name], now),
  ]);
  return Object.fromEntries(stamped) as unknown as UserModel;
}
