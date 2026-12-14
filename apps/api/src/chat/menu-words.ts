import type { ProductAllergen, ProductDto } from '@pastalavista/shared';

/*
 * Mots reconnus dans un message, en données. Comparaison sans accents, par mots entiers (pluriel
 * en « s » admis) ; une étoile finale accepte toute terminaison (formes russes). À faire relire.
 */

export const ALLERGEN_WORDS: Record<ProductAllergen['code'], readonly string[]> = {
  gluten: ['gluten', 'blé', 'wheat', 'глютен*', 'клейковин*', 'пшениц*'],
  crustaceans: [
    'crustacé',
    'crevette',
    'crustacean',
    'shellfish',
    'shrimp',
    'ракообразн*',
    'кревет*',
  ],
  eggs: ['œuf', 'egg', 'яйц*', 'яиц'],
  fish: ['poisson', 'fish', 'рыб*'],
  peanuts: ['arachide', 'cacahuète', 'cacahouète', 'peanut', 'арахис*'],
  soy: ['soja', 'soy', 'soya', 'соя', 'сои', 'сою', 'соев*'],
  milk: ['lait', 'lactose', 'laitage', 'milk', 'dairy', 'молок*', 'молочн*', 'лактоз*'],
  'tree-nuts': [
    'fruits à coque',
    'fruit à coque',
    'noix',
    'noisette',
    'amande',
    'pistache',
    'nut',
    'орех*',
  ],
  celery: ['céleri', 'celery', 'сельдере*'],
  mustard: ['moutarde', 'mustard', 'горчиц*'],
  sesame: ['sésame', 'sesame', 'кунжут*'],
  sulphites: ['sulfite', 'sulphite', 'сульфит*'],
  lupin: ['lupin', 'люпин*'],
  molluscs: ['mollusque', 'mollusc', 'mollusk', 'моллюск*'],
};

/** Formes courtes ou fléchies d'un produit ; son nom complet au catalogue est toujours reconnu. */
export const PRODUCT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'pasta-penne': ['пенне'],
  'pasta-complete': ['pâtes complètes', 'whole wheat', 'wholewheat', 'цельнозерн*'],
  'pasta-gluten-free': ['fusilli', 'фузилли'],
  'sauce-tomate': ['tomate', 'tomato', 'томатн*'],
  'sauce-bolognaise': ['bolognese', 'болоньезе'],
  'sauce-creme': ['crème', 'creamy', 'cream sauce', 'сливочн*'],
  'top-poulet': ['poulet', 'chicken', 'куриц*'],
  'top-thon': ['тунец', 'тунц*'],
  'top-oeuf': ['oeuf', 'egg', 'яйц*'],
  'top-mozzarella': ['моцарелл*'],
  'top-legumes': ['légumes', 'vegetables', 'овощ*'],
  'extra-parmesan': ['пармезан*'],
  'extra-pain-ail': ['pain à l’ail', 'garlic bread', 'чесночн*'],
  'drink-eau': ['eau', 'water', 'вод*'],
  'drink-limonade': ['lemonade', 'лимонад*'],
  'drink-jus': ['jus', 'juice', 'сок', 'сока'],
  'comp-classique': ['classique', 'classic', 'классик*'],
  'comp-veggie': ['veggie', 'вегги'],
  'comp-proteinee': ['protéinée'],
  'dessert-panna-cotta': ['panna cotta', 'панна котт*'],
  'dessert-yaourt-grec': ['yaourt', 'yogurt', 'йогурт*'],
};

export const DIET_WORDS = {
  glutenFree: ['sans gluten', 'gluten free', 'без глютена', 'безглютенов*'],
  vegetarian: ['végétarien', 'végétarienne', 'vegetarian', 'вегетариан*'],
} as const;

export const TOPIC_WORDS = {
  /** Annoncent une question sur les allergènes, même sans en nommer un. */
  allergens: [
    'allergie',
    'allergique',
    'allergène',
    'allergy',
    'allergic',
    'allergen',
    'intolérant',
    'intolérance',
    'intolerant',
    'contient',
    'contiennent',
    'contain',
    'содерж*',
    'аллерг*',
    'непереносимост*',
  ],
  calories: ['calorie', 'kcal', 'калори*', 'ккал'],
  quantityQuestion: ['combien', 'how many', 'how much', 'сколько'],
  payment: [
    'payer',
    'paie',
    'paye',
    'paiement',
    'pay',
    'payment',
    'carte bancaire',
    'carte bleue',
    'espèces',
    'cash',
    'credit card',
    'оплат*',
    'платить',
    'заплатить',
    'наличн*',
    'картой',
  ],
} as const;

/** Minuscules, sans accents ni ponctuation, mots séparés et entourés d'une espace. */
function fold(text: string): string {
  const plain = text
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  return ` ${plain} `;
}

function matcher(word: string): RegExp {
  const prefix = word.endsWith('*');
  const plain = fold(prefix ? word.slice(0, -1) : word).trim();
  // Un mot replié ne contient que lettres, chiffres et espaces : rien à échapper
  return new RegExp(prefix ? `(?<= )${plain}\\p{L}*(?= )` : `(?<= )${plain}s?(?= )`, 'gu');
}

export function mentions(message: string, words: readonly string[]): boolean {
  const text = fold(message);
  return words.some((word) => matcher(word).test(text));
}

export interface Question {
  allergens: ProductAllergen['code'][];
  products: ProductDto[];
}

/**
 * Allergènes et produits cités. Les mots d'un allergène sont retirés avant de chercher les
 * produits (« de l'œuf dans le pesto » ne vise que le pesto), et le nom le plus long l'emporte.
 */
export function findMentions(
  message: string,
  products: readonly ProductDto[],
  options: { allergens: boolean },
): Question {
  let text = fold(message);
  const take = (word: string): boolean => {
    const rest = text.replace(matcher(word), '');
    const found = rest !== text;
    text = rest;
    return found;
  };

  const allergens: ProductAllergen['code'][] = [];
  if (options.allergens) {
    for (const [code, words] of Object.entries(ALLERGEN_WORDS)) {
      // Tous les mots sont retirés, même après une première correspondance
      if (words.filter(take).length > 0) allergens.push(code as ProductAllergen['code']);
    }
  }

  const names = products
    .flatMap((product) =>
      [product.name, ...(PRODUCT_ALIASES[product.id] ?? [])].map((word) => ({ product, word })),
    )
    .sort((a, b) => b.word.length - a.word.length);
  const found = new Set<ProductDto>();
  for (const { product, word } of names) {
    if (take(word)) found.add(product);
  }
  return { allergens, products: [...found].sort((a, b) => a.sortOrder - b.sortOrder) };
}
