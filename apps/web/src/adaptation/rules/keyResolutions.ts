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
    weakestToStrongest: ['RU-pace-express', 'RU5'],
    reason: 'Le guidage accepté prime sur le parcours pressé.',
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
    key: 'dialogue.helpPrompt',
    weakestToStrongest: ['RU4', 'RU8'],
    reason: 'Conditions exclusives (sans réponse ou refus) ; en cas d’erreur, le refus l’emporte.',
  },
];
