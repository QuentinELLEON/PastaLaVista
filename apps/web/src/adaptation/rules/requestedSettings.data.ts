import type { Rule } from '@pastalavista/shared';

/**
 * Réglages d'écran demandés (RQ) : choisis par le client, ou devinés puis acceptés. Ils priment
 * sur toute déduction (au plus 350) et sur « Masquer » (360), qui efface la demande de kcal au
 * moment du clic. Le contraste passe par RA1 ; la langue est une donnée du contexte.
 * Texte agrandi et thème sombre relèvent de l'accessibilité : aucune règle ne les déduit, et ils
 * restent dans l'aperçu « IHM standard ». Sans demande, l'IHM est claire à la taille standard.
 * Deux demandes opposées s'excluent : leurs priorités diffèrent seulement pour être déclarées.
 */
export const REQUESTED_SETTING_RULES: readonly Rule[] = [
  {
    id: 'RQ-text-large',
    summary: 'Texte agrandi demandé.',
    levels: ['presentation'],
    axis: 'accessibility',
    priority: 1000,
    when: { fact: 'requestedTextScale', op: 'eq', value: 'large' },
    patch: { presentation: { textScale: 'large' } },
  },
  {
    id: 'RQ-theme-dark',
    summary: 'Thème sombre demandé.',
    levels: ['presentation'],
    axis: 'accessibility',
    priority: 1000,
    when: { fact: 'requestedTheme', op: 'eq', value: 'dark' },
    patch: { presentation: { theme: 'dark' } },
  },
  {
    id: 'RQ-density-comfortable',
    summary: 'Grands boutons demandés.',
    levels: ['presentation'],
    axis: 'user',
    priority: 370,
    when: { fact: 'requestedDensity', op: 'eq', value: 'comfortable' },
    patch: { presentation: { density: 'comfortable' } },
  },
  {
    id: 'RQ-density-standard',
    summary: 'Taille standard demandée.',
    levels: ['presentation'],
    axis: 'user',
    priority: 371,
    when: { fact: 'requestedDensity', op: 'eq', value: 'standard' },
    patch: { presentation: { density: 'standard' } },
  },
  {
    id: 'RQ-journey-guided',
    summary: 'Parcours guidé demandé : relecture de l’assiette et indication du lieu de paiement.',
    levels: ['content', 'dialogue'],
    axis: 'user',
    priority: 370,
    when: { fact: 'requestedJourney', op: 'eq', value: 'guided' },
    patch: {
      content: { showWherePayGuide: true },
      dialogue: { journey: 'guided', confirmEachStep: true },
    },
  },
  {
    id: 'RQ-descriptions-on',
    summary: 'Descriptions des produits demandées.',
    levels: ['content'],
    axis: 'user',
    priority: 370,
    when: { fact: 'requestedDescriptions', op: 'eq', value: true },
    patch: { content: { showDescriptions: true } },
  },
  {
    id: 'RQ-descriptions-off',
    summary: 'Descriptions des produits retirées à la demande du client.',
    levels: ['content'],
    axis: 'user',
    priority: 371,
    when: { fact: 'requestedDescriptions', op: 'eq', value: false },
    patch: { content: { showDescriptions: false } },
  },
  {
    id: 'RQ-nutrition-on',
    summary: 'Kcal et protéines demandées.',
    levels: ['content'],
    axis: 'user',
    priority: 370,
    when: { fact: 'requestedNutrition', op: 'eq', value: true },
    patch: { content: { showNutrition: true } },
  },
  {
    id: 'RQ-nutrition-off',
    summary: 'Kcal et protéines retirées à la demande du client.',
    levels: ['content'],
    axis: 'user',
    priority: 371,
    when: { fact: 'requestedNutrition', op: 'eq', value: false },
    patch: { content: { showNutrition: false } },
  },
];
