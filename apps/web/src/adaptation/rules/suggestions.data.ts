import type { SuggestionPolicy } from '../../suggestion/types';
import { THRESHOLDS } from './thresholds.config';

/**
 * Politique de suggestion EXPRIMÉE COMME DES DONNÉES (L34, L35) : stratégies par facette du
 * modèle utilisateur, emplacements, sources et nombres. Chaque stratégie est activée par une
 * règle d'adaptation (`RU-suggest-*` dans rules.data.ts) ; `standard` s'applique toujours.
 * Le moteur de `suggestion/` lit les règles des stratégies actives, de la plus prioritaire à la
 * moins prioritaire ; les filtres obligatoires (filtres alimentaires, produits déjà au panier,
 * refus de la session) passent avant tout classement. Une stratégie = une ligne de la matrice
 * « suggestions × profil » (docs/conception/02-adaptations.md, A20).
 */
export const SUGGESTION_POLICY: SuggestionPolicy = {
  limits: {
    'for-you': THRESHOLDS.suggestions.forYouMax,
    'after-add': THRESHOLDS.suggestions.afterAddMax,
    checkout: THRESHOLDS.suggestions.checkoutMax,
  },
  // Ordre de priorité : le premier l'emporte pour l'ordre des candidats et la déduplication
  strategies: [
    {
      id: 'hurried',
      facet: 'pace',
      summary:
        'Pressé : une suggestion en un appui, aucune ensuite. Réservée au parcours pressé (#23), qui l’activera.',
      limits: { 'for-you': 1, 'after-add': 0, checkout: 0 },
    },
    {
      id: 'guided',
      facet: 'guidance',
      summary: 'Guidé ou autre langue : peu de choix, expliqués, et aucune pression au paiement.',
      limits: {
        'for-you': THRESHOLDS.suggestions.guidedForYouMax,
        'after-add': 1,
        checkout: 0,
      },
    },
    {
      id: 'regular',
      facet: 'identity',
      summary: 'Habitué : ce qu’il commande et ajoute d’habitude ; pas d’insistance au paiement.',
      limits: { checkout: 1 },
    },
    {
      id: 'group',
      facet: 'party',
      summary: 'Accompagné : de quoi varier, une boisson pour chacun, l’offre duo au paiement.',
    },
    {
      id: 'protein',
      facet: 'nutrition',
      summary: 'Intérêt protéines : compositions, garnitures et desserts les plus protéinés.',
    },
    {
      id: 'tendency',
      facet: 'affinities',
      summary: 'Tendance végé ou viande (D4) : même tendance, sans étiquette à l’écran.',
    },
    { id: 'standard', facet: '—', summary: 'IHM standard : populaires, découverte, compléments.' },
  ],
  rules: [
    // Habitué (identité)
    {
      id: 'SG-regular-reorder',
      strategy: 'regular',
      summary: 'Pour vous : les plats qu’il a déjà commandés, du plus fréquent au moins fréquent.',
      placement: 'for-you',
      reason: 'reorder',
      maxItems: 2,
    },
    {
      id: 'SG-regular-addon',
      strategy: 'regular',
      summary: 'Après un plat : ce qu’il ajoute d’habitude (extra, boisson ou dessert).',
      placement: 'after-add',
      reason: 'usual-addon',
      maxItems: 1,
    },
    // Accompagné (groupe)
    {
      id: 'SG-checkout-group',
      strategy: 'group',
      summary: 'Avant de payer, à la borne : l’offre duo remplace toute autre suggestion (D7).',
      placement: 'checkout',
      reason: 'group-offer',
      maxItems: 1,
    },
    {
      id: 'SG-group-variety',
      strategy: 'group',
      summary:
        'Pour vous : des compositions d’une autre tendance que celles du panier, pour varier.',
      placement: 'for-you',
      reason: 'variety',
      maxItems: 2,
    },
    {
      id: 'SG-group-drinks',
      strategy: 'group',
      summary: 'Après un plat : une boisson tant qu’il y a moins de boissons que de plats.',
      placement: 'after-add',
      reason: 'drink-for-each',
      maxItems: 3,
    },
    {
      id: 'SG-group-drinks-checkout',
      strategy: 'group',
      summary: 'Avant de payer : une boisson pour chacun, s’il en manque.',
      placement: 'checkout',
      reason: 'drink-for-each',
      maxItems: 3,
    },
    // Intérêt protéines (nutrition)
    {
      id: 'SG-protein-rich',
      strategy: 'protein',
      summary: 'Pour vous : les compositions les plus protéinées.',
      placement: 'for-you',
      reason: 'protein-rich',
      maxItems: 3,
    },
    {
      id: 'SG-protein-topping',
      strategy: 'protein',
      summary: 'Après un plat : la garniture la plus protéinée.',
      placement: 'after-add',
      reason: 'additional-protein',
      maxItems: 3,
      order: 'protein',
    },
    {
      id: 'SG-protein-dessert',
      strategy: 'protein',
      summary: 'Avant de payer : le dessert le plus protéiné.',
      placement: 'checkout',
      reason: 'complementary-dessert',
      maxItems: 3,
      skipWhenCartHas: 'dessert',
      order: 'protein',
    },
    // Tendance végé ou viande (affinités, D4)
    {
      id: 'SG-tendency-compositions',
      strategy: 'tendency',
      summary: 'Pour vous : des compositions de la même tendance.',
      placement: 'for-you',
      reason: 'tendency',
      maxItems: 3,
    },
    {
      id: 'SG-tendency-topping',
      strategy: 'tendency',
      summary: 'Après un plat : une garniture de la même tendance.',
      placement: 'after-add',
      reason: 'matching-topping',
      maxItems: 2,
    },
    // Guidé ou autre langue (accompagnement)
    {
      id: 'SG-guided-signature',
      strategy: 'guided',
      summary: 'Pour vous : les plats emblématiques, présentés avec une explication.',
      placement: 'for-you',
      reason: 'signature',
      maxItems: 3,
    },
    // IHM standard
    {
      id: 'SG-for-you-affinity',
      strategy: 'standard',
      summary: 'Pour vous : un produit dans l’esprit des choix observés, en premier.',
      placement: 'for-you',
      reason: 'affinity',
      maxItems: 1,
    },
    {
      id: 'SG-for-you-popular',
      strategy: 'standard',
      summary: 'Pour vous : les compositions populaires (IHM standard, jamais vide).',
      placement: 'for-you',
      reason: 'popular',
      maxItems: 3,
    },
    {
      id: 'SG-for-you-discovery',
      strategy: 'standard',
      summary: 'Pour vous : une découverte, dessert (sinon formule) pas encore au panier.',
      placement: 'for-you',
      reason: 'discovery',
      maxItems: 1,
    },
    {
      id: 'SG-after-add-protein',
      strategy: 'standard',
      summary: 'Après un plat, client qui cherche des protéines : une garniture protéinée.',
      placement: 'after-add',
      reason: 'additional-protein',
      // Les trois garnitures restent candidates : le mode protéines classe la plus riche en tête
      maxItems: 3,
      modes: ['need-based'],
    },
    {
      id: 'SG-after-add-drink',
      strategy: 'standard',
      summary: 'Après un plat sans boisson au panier : une boisson.',
      placement: 'after-add',
      reason: 'complementary-drink',
      maxItems: 3,
      skipWhenCartHas: 'drink',
    },
    {
      id: 'SG-after-add-dessert',
      strategy: 'standard',
      summary: 'Après un plat, boisson déjà prise : un dessert.',
      placement: 'after-add',
      reason: 'complementary-dessert',
      maxItems: 3,
      skipWhenCartHas: 'dessert',
    },
    {
      id: 'SG-checkout-protein',
      strategy: 'standard',
      summary: 'Avant de payer, client qui cherche des protéines : une garniture protéinée.',
      placement: 'checkout',
      reason: 'additional-protein',
      maxItems: 3,
      modes: ['need-based'],
    },
    {
      id: 'SG-checkout-drink',
      strategy: 'standard',
      summary: 'Avant de payer, sans boisson au panier : une boisson.',
      placement: 'checkout',
      reason: 'complementary-drink',
      maxItems: 3,
      skipWhenCartHas: 'drink',
    },
    {
      id: 'SG-checkout-dessert',
      strategy: 'standard',
      summary: 'Avant de payer, sans dessert au panier : un dessert de dernière minute.',
      placement: 'checkout',
      reason: 'complementary-dessert',
      maxItems: 3,
      skipWhenCartHas: 'dessert',
    },
  ],
};

/** Drapeau d'IHM (UiConfig.content) qui active chaque stratégie, écrit par une règle `RU-suggest-*`. */
export const STRATEGY_FLAGS = {
  hurried: 'suggestHurried',
  guided: 'suggestGuided',
  regular: 'suggestUsual',
  group: 'suggestGroup',
  protein: 'suggestProtein',
  tendency: 'suggestTendency',
} as const;
