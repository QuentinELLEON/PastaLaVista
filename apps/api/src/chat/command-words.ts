/*
 * Mots des commandes, en données (mêmes règles de comparaison que `menu-words.ts`).
 * Textes russes à faire relire.
 */

export const COMMAND_WORDS = {
  add: [
    'ajoute',
    'ajoutez',
    'ajouter',
    'rajoute',
    'rajoutez',
    'prends',
    'prendre',
    'add',
    'добавь',
    'добавьте',
    'добавить',
    'возьму',
  ],
  remove: [
    'enlève',
    'enlevez',
    'enlever',
    'retire',
    'retirez',
    'retirer',
    'supprime',
    'supprimez',
    'supprimer',
    'remove',
    'delete',
    'убери',
    'уберите',
    'убрать',
    'удали',
    'удалите',
  ],
} as const;

export type Command = keyof typeof COMMAND_WORDS;

/** « La première », « la deuxième »... : l'indice dans les dernières propositions. */
export const ORDINAL_WORDS: readonly (readonly string[])[] = [
  ['premier', 'première', '1er', '1ère', '1re', 'first', 'первый', 'первую', 'первое', 'первая'],
  ['deuxième', 'second', 'seconde', '2ème', '2nd', 'второй', 'вторую', 'второе', 'вторая'],
  ['troisième', '3ème', 'third', '3rd', 'третий', 'третью', 'третье', 'третья'],
];

export const LAST_WORDS = ['dernier', 'dernière', 'last', 'последн*'];

export const PRONOUN_WORDS = ['ça', 'celui là', 'celle là', 'it', 'that one', 'это', 'её', 'его'];

/** Familles désignées sans nom de produit. */
export const KIND_WORDS = {
  drink: ['boisson', 'drink', 'напит*'],
  dessert: ['dessert', 'десерт*'],
} as const;
