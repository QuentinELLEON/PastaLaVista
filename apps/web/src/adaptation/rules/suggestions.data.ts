import type { SuggestionPolicy } from '../../suggestion/types';
import { THRESHOLDS } from './thresholds.config';

/**
 * Politique de suggestion EXPRIMÉE COMME DES DONNÉES (L34) : emplacements, sources et nombres.
 * Le moteur de `suggestion/` lit ces règles dans l'ordre ; les filtres obligatoires (filtres
 * alimentaires, produits déjà au panier, refus de la session) passent avant tout classement.
 * Les stratégies propres à chaque profil (L35) s'ajouteront ici.
 */
export const SUGGESTION_POLICY: SuggestionPolicy = {
  limits: {
    'for-you': THRESHOLDS.suggestions.forYouMax,
    'after-add': THRESHOLDS.suggestions.afterAddMax,
    checkout: THRESHOLDS.suggestions.checkoutMax,
  },
  rules: [
    {
      id: 'SG-for-you-affinity',
      summary: 'Pour vous : un produit dans l’esprit des choix observés, en premier.',
      placement: 'for-you',
      reason: 'affinity',
      maxItems: 1,
    },
    {
      id: 'SG-for-you-popular',
      summary: 'Pour vous : les compositions populaires (IHM standard, jamais vide).',
      placement: 'for-you',
      reason: 'popular',
      maxItems: 3,
    },
    {
      id: 'SG-for-you-discovery',
      summary: 'Pour vous : une découverte, dessert (sinon formule) pas encore au panier.',
      placement: 'for-you',
      reason: 'discovery',
      maxItems: 1,
    },
    {
      id: 'SG-after-add-protein',
      summary: 'Après un plat, client qui cherche des protéines : une garniture protéinée.',
      placement: 'after-add',
      reason: 'additional-protein',
      // Les trois garnitures restent candidates : le mode protéines classe la plus riche en tête
      maxItems: 3,
      modes: ['need-based'],
    },
    {
      id: 'SG-after-add-drink',
      summary: 'Après un plat sans boisson au panier : une boisson.',
      placement: 'after-add',
      reason: 'complementary-drink',
      maxItems: 3,
      skipWhenCartHas: 'drink',
    },
    {
      id: 'SG-after-add-dessert',
      summary: 'Après un plat, boisson déjà prise : un dessert.',
      placement: 'after-add',
      reason: 'complementary-dessert',
      maxItems: 3,
      skipWhenCartHas: 'dessert',
    },
    {
      id: 'SG-checkout-group',
      summary: 'Avant de payer, client accompagné : l’offre duo remplace toute autre suggestion.',
      placement: 'checkout',
      reason: 'group-offer',
      maxItems: 1,
    },
    {
      id: 'SG-checkout-protein',
      summary: 'Avant de payer, client qui cherche des protéines : une garniture protéinée.',
      placement: 'checkout',
      reason: 'additional-protein',
      // Les trois garnitures restent candidates : le mode protéines classe la plus riche en tête
      maxItems: 3,
      modes: ['need-based'],
    },
    {
      id: 'SG-checkout-drink',
      summary: 'Avant de payer, sans boisson au panier : une boisson.',
      placement: 'checkout',
      reason: 'complementary-drink',
      maxItems: 3,
      skipWhenCartHas: 'drink',
    },
    {
      id: 'SG-checkout-dessert',
      summary: 'Avant de payer, sans dessert au panier : un dessert de dernière minute.',
      placement: 'checkout',
      reason: 'complementary-dessert',
      maxItems: 3,
      skipWhenCartHas: 'dessert',
    },
  ],
};
