import type { Rule } from '@pastalavista/shared';
import { REQUESTED_SETTING_RULES } from './requestedSettings.data';

/**
 * Règles d'adaptation EXPRIMÉES COMME DES DONNÉES (RU = axe Utilisateurs, RD = axe Dispositifs).
 * Chaque règle correspond à une ligne du catalogue de docs/reponse-sujet-adaptation.md (section 6).
 * Les seuils sont des références `{ threshold: 'chemin' }` vers thresholds.config.ts.
 *
 * Priorités : accessibilité 1000 > langue 900 > dispositif 500 > réglages demandés 370
 * > choix explicite (aide acceptée) 350
 * > compte 300 > aide refusée 250 > comportement déduit 200. En cas de conflit, la priorité
 * supérieure l'emporte ; chaque conflit possible est déclaré dans keyResolutions.ts.
 * L'identité (compte) ne fixe JAMAIS la longueur du parcours : le parcours express appartient
 * à la dimension « rythme », qui ne s'activera qu'avec l'accord du client.
 */
export const RULES: readonly Rule[] = [
  {
    id: 'RU-pace-offer',
    summary: 'Propose le parcours pressé après une série de gestes rapides.',
    levels: ['dialogue'],
    axis: 'user',
    priority: 200,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'kiosk' },
        { fact: 'pace', op: 'eq', value: 'offered' },
        { fact: 'helpAnswer', op: 'neq', value: 'accepted' },
        { fact: 'requestedJourney', op: 'neq', value: 'guided' },
      ],
    },
    patch: { dialogue: { paceOffer: true } },
  },
  {
    id: 'RU-pace-express',
    summary: 'Raccourcit la commande lorsque le client accepte le mode pressé.',
    levels: ['dialogue'],
    axis: 'user',
    priority: 340,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'kiosk' },
        { fact: 'pace', op: 'eq', value: 'hurried' },
        { fact: 'helpAnswer', op: 'neq', value: 'accepted' },
      ],
    },
    patch: { dialogue: { journey: 'express' } },
  },
  {
    id: 'RU-group-offer',
    summary: 'Propose l’offre duo quand le client est, ou se dit, accompagné.',
    levels: ['content'],
    axis: 'user',
    priority: 210,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'kiosk' },
        { fact: 'party', op: 'eq', value: 'accompanied' },
      ],
    },
    patch: { content: { groupOffer: 'duo' } },
  },
  {
    id: 'RA1',
    summary: 'Contraste élevé demandé : accessibilité prioritaire sur toute adaptation',
    levels: ['presentation'],
    axis: 'accessibility',
    priority: 1000,
    when: { fact: 'highContrast', op: 'eq', value: true },
    patch: { presentation: { highContrast: true } },
  },
  {
    id: 'RU1',
    summary: 'Compte connu avec assez de commandes : profil habitué, habituelle en premier',
    levels: ['content'],
    axis: 'user',
    priority: 300,
    when: { fact: 'customerOrderCount', op: 'gte', value: { threshold: 'regularMinOrders' } },
    patch: { profile: 'regular', content: { showUsualFirst: true } },
  },
  {
    id: 'RU2',
    summary: 'Profil habitué : une seule suggestion, carte enregistrée par défaut',
    levels: ['dialogue', 'content'],
    axis: 'user',
    priority: 300,
    when: { fact: 'customerOrderCount', op: 'gte', value: { threshold: 'regularMinOrders' } },
    patch: {
      content: { upsell: 'single' },
      dialogue: { defaultPayment: 'saved-card' },
    },
  },
  {
    id: 'RU3',
    summary: 'Langue différente du français : interface traduite, présentation du concept',
    levels: ['content'],
    axis: 'language',
    priority: 900,
    when: { fact: 'language', op: 'neq', value: 'fr' },
    patch: { content: { conceptIntro: true } },
  },
  {
    id: 'RU4',
    summary: 'Score de guidage atteint : proposer l’aide (jamais imposée)',
    levels: ['dialogue'],
    axis: 'user',
    priority: 200,
    when: {
      all: [
        { fact: 'helpAnswer', op: 'eq', value: 'none' },
        {
          any: [
            { fact: 'guidanceMode', op: 'eq', value: 'guided' },
            {
              all: [
                { fact: 'device', op: 'eq', value: 'kiosk' },
                { fact: 'guidanceScore', op: 'gte', value: { threshold: 'guidance.enterScore' } },
              ],
            },
          ],
        },
      ],
    },
    patch: { dialogue: { helpPrompt: true } },
  },
  {
    id: 'RU5',
    summary: 'Aide acceptée : descriptions, kcal, protéines, grands boutons, un sujet par écran',
    levels: ['content', 'presentation', 'dialogue'],
    axis: 'user',
    priority: 350,
    when: {
      all: [
        { fact: 'guidanceMode', op: 'eq', value: 'guided' },
        { fact: 'helpAnswer', op: 'eq', value: 'accepted' },
      ],
    },
    patch: {
      profile: 'guided',
      content: {
        showNutrition: true,
        nutritionControls: true,
        showDescriptions: true,
        showWherePayGuide: true,
      },
      presentation: { density: 'comfortable', optionStyle: 'rows' },
      dialogue: { journey: 'guided', confirmEachStep: true },
    },
  },
  {
    id: 'RU6',
    summary: 'Mode guidé sur la borne : délai d’inactivité allongé',
    levels: ['dialogue'],
    axis: 'user',
    priority: 350,
    when: {
      all: [
        { fact: 'guidanceMode', op: 'eq', value: 'guided' },
        { fact: 'helpAnswer', op: 'eq', value: 'accepted' },
        { fact: 'device', op: 'eq', value: 'kiosk' },
      ],
    },
    patch: { dialogue: { inactivityTimeoutMs: { threshold: 'inactivity.guidedMs' } } },
  },
  {
    id: 'RU7',
    summary: 'Mode guidé : vente additionnelle liée au besoin, sans pression',
    levels: ['content'],
    axis: 'user',
    priority: 350,
    when: {
      all: [
        { fact: 'guidanceMode', op: 'eq', value: 'guided' },
        { fact: 'helpAnswer', op: 'eq', value: 'accepted' },
      ],
    },
    patch: { content: { upsell: 'need-based' } },
  },
  {
    id: 'RU8',
    summary:
      'Aide refusée : retour au standard à la fin de l’étape (la sortie par score < seuil est gérée par l’hystérésis du contexte)',
    levels: ['dialogue'],
    axis: 'user',
    priority: 250,
    when: { fact: 'helpAnswer', op: 'eq', value: 'declined' },
    patch: { profile: 'standard', dialogue: { helpPrompt: false } },
  },
  {
    id: 'RU-nutrition-affinity',
    summary: 'Affinité protéines déduite des choix : montrer kcal, protéines et mode protéines.',
    levels: ['content'],
    axis: 'user',
    priority: 200,
    when: { fact: 'proteinAffinity', op: 'eq', value: true },
    patch: { content: { nutritionControls: true } },
  },
  {
    id: 'RU-nutrition-concept',
    summary:
      'Client guidé dans une autre langue que le français : la présentation du concept annonce les kcal, les commandes suivent.',
    levels: ['content'],
    axis: 'user',
    priority: 205,
    when: {
      all: [
        { fact: 'guidanceMode', op: 'eq', value: 'guided' },
        { fact: 'language', op: 'neq', value: 'fr' },
      ],
    },
    patch: { content: { nutritionControls: true } },
  },
  {
    id: 'RU-nutrition-explicit',
    summary: 'Kcal ou mode protéines choisis (aide « ? ») : les commandes restent là pour revenir.',
    levels: ['content'],
    axis: 'user',
    priority: 355,
    when: { fact: 'nutritionExplicit', op: 'eq', value: true },
    patch: { content: { nutritionControls: true } },
  },
  {
    id: 'RU-nutrition-dismissed',
    summary: 'Le client masque les commandes kcal/protéines : retour à l’affichage standard.',
    levels: ['content'],
    axis: 'user',
    priority: 360,
    when: { fact: 'nutritionControlsDismissed', op: 'eq', value: true },
    patch: { content: { nutritionControls: false, showNutrition: false } },
  },
  {
    id: 'RU-dietary-gluten-free',
    summary:
      'Produit sans gluten choisi : filtres alimentaires mis en évidence, sans en cocher aucun (aucune allergie déduite).',
    levels: ['content'],
    axis: 'user',
    priority: 200,
    when: { fact: 'glutenFreeChosen', op: 'eq', value: true },
    patch: { content: { dietaryControls: true } },
  },
  {
    id: 'RU-dietary-used',
    summary: 'Filtres alimentaires déjà utilisés pendant la session : ils restent mis en évidence.',
    levels: ['content'],
    axis: 'user',
    priority: 355,
    when: { fact: 'dietaryFiltersUsed', op: 'eq', value: true },
    patch: { content: { dietaryControls: true } },
  },
  {
    id: 'RU-suggest-usual',
    summary:
      'Habitué reconnu : ses plats déjà commandés et ses ajouts habituels en tête des suggestions.',
    levels: ['content'],
    axis: 'user',
    priority: 300,
    when: { fact: 'customerOrderCount', op: 'gte', value: { threshold: 'regularMinOrders' } },
    patch: { content: { suggestUsual: true } },
  },
  {
    id: 'RU-suggest-protein',
    summary:
      'Intérêt protéines (affinité déduite ou mode protéines) : compositions, garnitures et desserts les plus protéinés.',
    levels: ['content'],
    axis: 'user',
    priority: 200,
    when: {
      all: [
        {
          any: [
            { fact: 'proteinAffinity', op: 'eq', value: true },
            { fact: 'nutritionDisplay', op: 'eq', value: 'protein' },
          ],
        },
        { fact: 'nutritionControlsDismissed', op: 'eq', value: false },
      ],
    },
    patch: { content: { suggestProtein: true } },
  },
  {
    id: 'RU-suggest-guided',
    summary:
      'Client guidé ou dans une autre langue : 3 plats emblématiques expliqués, une seule suggestion ensuite, aucune au paiement.',
    levels: ['content', 'dialogue'],
    axis: 'user',
    priority: 350,
    when: {
      any: [
        {
          all: [
            { fact: 'guidanceMode', op: 'eq', value: 'guided' },
            { fact: 'helpAnswer', op: 'eq', value: 'accepted' },
          ],
        },
        { fact: 'language', op: 'neq', value: 'fr' },
      ],
    },
    patch: { content: { suggestGuided: true } },
  },
  {
    id: 'RU-suggest-group',
    summary: 'Client accompagné : compositions variées et une boisson pour chacun.',
    levels: ['content'],
    axis: 'user',
    priority: 210,
    when: { fact: 'party', op: 'eq', value: 'accompanied' },
    patch: { content: { suggestGroup: true } },
  },
  {
    id: 'RU-suggest-tendency',
    summary:
      'Tendance végé ou viande observée (D4) : compositions et garnitures de la même tendance, sans étiquette.',
    levels: ['content'],
    axis: 'user',
    priority: 200,
    when: { fact: 'foodTendency', op: 'neq', value: 'none' },
    patch: { content: { suggestTendency: true } },
  },
  ...REQUESTED_SETTING_RULES,
  {
    id: 'RD1',
    summary: 'Appareil tactile étroit hors mode borne : disposition smartphone',
    levels: ['presentation'],
    axis: 'device',
    priority: 500,
    when: { fact: 'device', op: 'eq', value: 'smartphone' },
    patch: { layout: 'smartphone' },
  },
  {
    id: 'RD2',
    summary: 'Smartphone : pas de paiement, génération du jeton, du QR code et du code',
    levels: ['dialogue'],
    axis: 'device',
    priority: 500,
    when: { fact: 'device', op: 'eq', value: 'smartphone' },
    patch: { dialogue: { paymentOnDevice: false, issueOrderToken: true } },
  },
  {
    id: 'RD3',
    summary:
      'Borne qui reçoit un jeton valide : écran « Commande retrouvée », panier et langue repris',
    levels: ['content', 'dialogue'],
    axis: 'device',
    priority: 500,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'kiosk' },
        { fact: 'handoverReceived', op: 'eq', value: true },
      ],
    },
    patch: { content: { showRetrievedBanner: true } },
  },
  {
    id: 'RD4',
    summary: 'Borne : saisie du code de commande possible si le téléphone est indisponible',
    levels: ['dialogue'],
    axis: 'device',
    priority: 500,
    when: { fact: 'device', op: 'eq', value: 'kiosk' },
    patch: { dialogue: { codeEntryFallback: true } },
  },
  {
    id: 'RD5',
    summary: 'Brouillon expiré ou déjà payé : message explicite et proposition de recommencer',
    levels: ['content'],
    axis: 'device',
    priority: 500,
    when: {
      any: [
        { fact: 'draftProblem', op: 'eq', value: 'expired' },
        { fact: 'draftProblem', op: 'eq', value: 'already-paid' },
      ],
    },
    patch: { content: { restartOffer: true } },
  },
  {
    id: 'RD6-chatbot',
    summary: 'Smartphone, aide demandée ou profil guidé : proposer le chatbot',
    levels: ['dialogue'],
    axis: 'device',
    priority: 500,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'smartphone' },
        {
          any: [
            { fact: 'helpRequested', op: 'eq', value: true },
            { fact: 'guidanceMode', op: 'eq', value: 'guided' },
          ],
        },
      ],
    },
    patch: { dialogue: { chatbotOffer: true } },
  },
  {
    id: 'RD6-staff',
    summary: 'Borne, aide demandée ou profil guidé : proposer d’appeler un employé',
    levels: ['dialogue'],
    axis: 'device',
    priority: 500,
    when: {
      all: [
        { fact: 'device', op: 'eq', value: 'kiosk' },
        {
          any: [
            { fact: 'helpRequested', op: 'eq', value: true },
            { fact: 'guidanceMode', op: 'eq', value: 'guided' },
          ],
        },
      ],
    },
    patch: { dialogue: { callStaffOffer: true } },
  },
];
