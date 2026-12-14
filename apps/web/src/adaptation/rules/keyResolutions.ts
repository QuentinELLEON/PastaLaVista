/**
 * Clés d'IHM écrites par plusieurs règles. Chaque cas est tranché ICI, de la règle la plus
 * faible à la plus forte ; les priorités doivent suivre cet ordre (vérifié par validateRules).
 * Toute autre clé n'a qu'une règle, donc qu'une dimension propriétaire.
 */
export interface KeyResolution {
  /** « profile » ou « section.clé », par exemple « content.upsell ». */
  key: string;
  weakestToStrongest: readonly string[];
  reason: string;
}

export const KEY_RESOLUTIONS: readonly KeyResolution[] = [
  {
    key: 'dialogue.journey',
    weakestToStrongest: ['RU-pace-express', 'RU5', 'RQ-journey-guided'],
    reason:
      'Le guidage accepté prime sur le parcours pressé ; un parcours demandé prime sur les deux.',
  },
  {
    key: 'dialogue.confirmEachStep',
    weakestToStrongest: ['RU5', 'RQ-journey-guided'],
    reason: 'Les deux règles ajoutent la relecture ; aucune ne la retire.',
  },
  {
    key: 'content.showWherePayGuide',
    weakestToStrongest: ['RU5', 'RQ-journey-guided'],
    reason: 'Les deux règles expliquent où payer ; aucune ne le masque.',
  },
  {
    key: 'content.showDescriptions',
    weakestToStrongest: ['RU5', 'RQ-descriptions-on', 'RQ-descriptions-off'],
    reason: 'Le réglage demandé prime sur le mode guidé ; les deux demandes s’excluent.',
  },
  {
    key: 'presentation.density',
    weakestToStrongest: ['RU5', 'RQ-density-comfortable', 'RQ-density-standard'],
    reason: 'Le réglage demandé prime sur le mode guidé ; les deux demandes s’excluent.',
  },
  {
    key: 'profile',
    weakestToStrongest: ['RU8', 'RU1', 'RU5'],
    reason:
      'Refuser l’aide ne fait pas perdre le statut d’habitué ; l’aide acceptée prime sur le compte.',
  },
  {
    key: 'content.upsell',
    weakestToStrongest: ['RU2', 'RU7'],
    reason:
      'Accepter l’aide est un choix explicite : la suggestion liée au besoin prime sur celle du compte.',
  },
  {
    key: 'content.nutritionControls',
    weakestToStrongest: [
      'RU-nutrition-affinity',
      'RU-nutrition-concept',
      'RU5',
      'RU-nutrition-explicit',
      'RU-nutrition-dismissed',
    ],
    reason:
      'Les déclencheurs affichent tous les commandes ; seul le client peut les masquer, et son choix l’emporte.',
  },
  {
    key: 'content.showNutrition',
    weakestToStrongest: ['RU5', 'RU-nutrition-dismissed', 'RQ-nutrition-on', 'RQ-nutrition-off'],
    reason:
      'Masquer les commandes kcal prime sur le mode guidé. « Masquer » efface la demande en cours : une demande encore présente est donc plus récente et l’emporte.',
  },
  {
    key: 'content.dietaryControls',
    weakestToStrongest: ['RU-dietary-gluten-free', 'RU-dietary-used'],
    reason: 'Les deux règles affichent les filtres ; aucune ne les masque.',
  },
  {
    key: 'dialogue.helpPrompt',
    weakestToStrongest: ['RU4', 'RU8'],
    reason: 'Conditions exclusives (sans réponse ou refus) ; en cas d’erreur, le refus l’emporte.',
  },
];
