import type { Locale } from '@pastalavista/shared';

/** Origine d'une valeur : elle décide de qui l'emporte en cas de désaccord. */
export type FacetSource = 'default' | 'inferred' | 'account' | 'explicit';

/** Une dimension du modèle utilisateur, avec de quoi expliquer la décision. */
export interface Facet<T> {
  value: T;
  source: FacetSource;
  /** De 0 à 1 ; 1 pour un choix explicite. */
  confidence: number;
  /** Observations à l'origine de la valeur. */
  evidence: readonly string[];
  /** Instant depuis lequel la valeur et sa source sont inchangées (ms). */
  since: number;
}

export type Identity = 'guest' | 'known' | 'regular';
export type Pace = 'free' | 'offered' | 'hurried';
export type Guidance = 'autonomous' | 'offered' | 'guided';
export type NutritionDisplay = 'hidden' | 'detailed' | 'protein';
export type Party = 'unknown' | 'alone' | 'accompanied';

/** Filtres choisis par le client ; leurs valeurs seront typées avec les données du catalogue. */
export interface DietaryFilters {
  avoidedAllergens: readonly string[];
  diets: readonly string[];
}

/** Intérêt observé pendant la session (identifiant de produit ou de catégorie). */
export interface Affinity {
  targetId: string;
}

/**
 * Dimensions indépendantes du client : chacune répond à une question différente.
 * Le modèle vit en mémoire pour la session ; il n'est ni envoyé à l'API, ni journalisé.
 */
export interface UserModel {
  identity: Facet<Identity>;
  pace: Facet<Pace>;
  guidance: Facet<Guidance>;
  language: Facet<Locale>;
  nutrition: Facet<NutritionDisplay>;
  dietary: Facet<DietaryFilters>;
  affinities: Facet<readonly Affinity[]>;
  party: Facet<Party>;
}

export type FacetName = keyof UserModel;
