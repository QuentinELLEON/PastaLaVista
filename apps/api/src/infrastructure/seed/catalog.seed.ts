import type { ProductAllergen, ProductKind, TranslatedText } from '@pastalavista/shared';
import type { Category, Product } from '../../domain/entities';

// Données FICTIVES, y compris les allergènes et régimes, à valider par l'équipe avant fusion.
// Les textes russes sont à faire relire par un locuteur natif.

type Texts = [fr: [string, string], en: [string, string], ru: [string, string]];

function texts([fr, en, ru]: Texts): TranslatedText[] {
  return [
    { locale: 'fr', name: fr[0], description: fr[1] },
    { locale: 'en', name: en[0], description: en[1] },
    { locale: 'ru', name: ru[0], description: ru[1] },
  ];
}

export const CATEGORY_SEED: Category[] = [
  {
    id: 'cat-composer',
    sortOrder: 0,
    translations: texts([
      ['Composer', ''],
      ['Build your own', ''],
      ['Составить', ''],
    ]),
  },
  {
    id: 'cat-populaires',
    sortOrder: 1,
    translations: texts([
      ['Populaires', ''],
      ['Popular', ''],
      ['Популярное', ''],
    ]),
  },
  {
    id: 'cat-boissons',
    sortOrder: 2,
    translations: texts([
      ['Boissons', ''],
      ['Drinks', ''],
      ['Напитки', ''],
    ]),
  },
  {
    id: 'cat-desserts',
    sortOrder: 3,
    translations: texts([
      ['Desserts', ''],
      ['Desserts', ''],
      ['Десерты', ''],
    ]),
  },
  {
    id: 'cat-menus',
    sortOrder: 4,
    translations: texts([
      ['Menus', ''],
      ['Menus', ''],
      ['Меню', ''],
    ]),
  },
];

interface ProductSeedInput {
  id: string;
  kind: ProductKind;
  categoryId: string;
  priceCents: number;
  kcal: number;
  proteinG: number;
  xl?: [kcal: number, proteinG: number];
  slowCarb?: boolean;
  items?: Product['compositionItems'];
  allergens?: Product['allergens'];
  dietTags?: Product['dietTags'];
  text: Texts;
}

function product(order: number, input: ProductSeedInput): Product {
  return {
    id: input.id,
    kind: input.kind,
    categoryId: input.categoryId,
    priceCents: input.priceCents,
    kcal: input.kcal,
    proteinG: input.proteinG,
    xlKcal: input.xl?.[0] ?? null,
    xlProteinG: input.xl?.[1] ?? null,
    isSlowCarb: input.slowCarb ?? false,
    sortOrder: order,
    translations: texts(input.text),
    compositionItems: input.items ?? [],
    allergenStatus: input.allergens === undefined ? 'unknown' : 'declared',
    allergens: input.allergens ?? [],
    dietTags: input.dietTags ?? [],
  };
}

function contains(...codes: ProductAllergen['code'][]): ProductAllergen[] {
  return codes.map((code) => ({ code, presence: 'contains' }));
}

const COMPOSER = 'cat-composer';
const DESSERTS = 'cat-desserts';
const MENUS = 'cat-menus';
const seeds: ProductSeedInput[] = [
  {
    id: 'pasta-penne',
    kind: 'pasta',
    categoryId: COMPOSER,
    priceCents: 850,
    kcal: 420,
    proteinG: 14,
    xl: [630, 21],
    allergens: [...contains('gluten'), { code: 'eggs', presence: 'may-contain' }],
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    text: [
      ['Penne', 'Pâtes tubulaires classiques'],
      ['Penne', 'Classic tube-shaped pasta'],
      ['Пенне', 'Классическая паста-трубочки'],
    ],
  },
  {
    id: 'pasta-spaghetti',
    kind: 'pasta',
    categoryId: COMPOSER,
    priceCents: 850,
    kcal: 410,
    proteinG: 14,
    xl: [615, 21],
    allergens: contains('gluten'),
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    text: [
      ['Spaghetti', 'Longues pâtes fines'],
      ['Spaghetti', 'Long thin pasta'],
      ['Спагетти', 'Длинная тонкая паста'],
    ],
  },
  {
    id: 'pasta-tagliatelle',
    kind: 'pasta',
    categoryId: COMPOSER,
    priceCents: 900,
    kcal: 430,
    proteinG: 15,
    xl: [645, 22],
    allergens: contains('gluten', 'eggs'),
    dietTags: [{ code: 'vegetarian' }, { code: 'pork-free' }],
    text: [
      ['Tagliatelle', 'Rubans de pâtes larges'],
      ['Tagliatelle', 'Wide ribbon pasta'],
      ['Тальятелле', 'Широкая лентовидная паста'],
    ],
  },
  {
    id: 'pasta-complete',
    kind: 'pasta',
    categoryId: COMPOSER,
    priceCents: 900,
    kcal: 480,
    proteinG: 19,
    xl: [720, 28],
    allergens: contains('gluten'),
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    slowCarb: true,
    text: [
      ['Complètes', 'Pâtes complètes : sucres lents'],
      ['Whole-wheat', 'Whole-wheat pasta: slow carbs'],
      ['Цельнозерновые', 'Цельнозерновая паста: медленные углеводы'],
    ],
  },
  {
    id: 'pasta-gluten-free',
    kind: 'pasta',
    categoryId: COMPOSER,
    priceCents: 950,
    kcal: 410,
    proteinG: 9,
    xl: [615, 14],
    allergens: [{ code: 'gluten', presence: 'may-contain' }],
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    text: [
      [
        'Fusilli maïs-riz',
        'Recette sans ingrédient contenant du gluten. Traces possibles de gluten.',
      ],
      [
        'Corn and rice fusilli',
        'Made without gluten-containing ingredients. May contain traces of gluten.',
      ],
      ['Фузилли из кукурузы и риса', 'Без ингредиентов с глютеном. Возможны следы глютена.'],
    ],
  },
  {
    id: 'sauce-tomate',
    kind: 'sauce',
    categoryId: COMPOSER,
    priceCents: 0,
    kcal: 80,
    proteinG: 2,
    allergens: [],
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    text: [
      ['Tomate basilic', 'Sauce tomate et basilic'],
      ['Tomato basil', 'Tomato and basil sauce'],
      ['Томатный с базиликом', 'Томатный соус с базиликом'],
    ],
  },
  {
    id: 'sauce-bolognaise',
    kind: 'sauce',
    categoryId: COMPOSER,
    priceCents: 100,
    kcal: 250,
    proteinG: 14,
    allergens: contains('celery'),
    dietTags: [{ code: 'meat' }, { code: 'pork-free' }],
    text: [
      ['Bolognaise', 'Sauce tomate et bœuf haché'],
      ['Bolognese', 'Tomato and minced beef sauce'],
      ['Болоньезе', 'Томатный соус с говяжьим фаршем'],
    ],
  },
  {
    id: 'sauce-pesto',
    kind: 'sauce',
    categoryId: COMPOSER,
    priceCents: 100,
    kcal: 190,
    proteinG: 4,
    allergens: [...contains('milk'), { code: 'tree-nuts', presence: 'may-contain' }],
    text: [
      ['Pesto', 'Basilic, pignons et parmesan'],
      ['Pesto', 'Basil, pine nuts and parmesan'],
      ['Песто', 'Базилик, кедровые орехи и пармезан'],
    ],
  },
  {
    id: 'sauce-creme',
    kind: 'sauce',
    categoryId: COMPOSER,
    priceCents: 100,
    kcal: 210,
    proteinG: 4,
    allergens: contains('milk'),
    text: [
      ['Crème champignons', 'Sauce crémeuse aux champignons'],
      ['Mushroom cream', 'Creamy mushroom sauce'],
      ['Сливочно-грибной', 'Сливочный соус с грибами'],
    ],
  },
  {
    id: 'top-poulet',
    kind: 'topping',
    categoryId: COMPOSER,
    priceCents: 250,
    kcal: 165,
    proteinG: 31,
    allergens: [],
    dietTags: [{ code: 'poultry' }, { code: 'pork-free' }],
    text: [
      ['Poulet grillé', 'Blanc de poulet grillé'],
      ['Grilled chicken', 'Grilled chicken breast'],
      ['Курица на гриле', 'Куриная грудка'],
    ],
  },
  {
    id: 'top-thon',
    kind: 'topping',
    categoryId: COMPOSER,
    priceCents: 200,
    kcal: 110,
    proteinG: 24,
    allergens: contains('fish'),
    text: [
      ['Thon', 'Thon au naturel'],
      ['Tuna', 'Tuna in its own juice'],
      ['Тунец', 'В собственном соку'],
    ],
  },
  {
    id: 'top-oeuf',
    kind: 'topping',
    categoryId: COMPOSER,
    priceCents: 100,
    kcal: 78,
    proteinG: 6,
    allergens: contains('eggs'),
    dietTags: [{ code: 'vegetarian' }, { code: 'pork-free' }],
    text: [
      ['Œuf', 'Un œuf dur'],
      ['Egg', 'One hard-boiled egg'],
      ['Яйцо вкрутую', 'Одно яйцо'],
    ],
  },
  {
    id: 'top-mozzarella',
    kind: 'topping',
    categoryId: COMPOSER,
    priceCents: 150,
    kcal: 85,
    proteinG: 6,
    allergens: contains('milk'),
    text: [
      ['Mozzarella', 'Boules de mozzarella'],
      ['Mozzarella', 'Mozzarella pearls'],
      ['Моцарелла', 'Шарики моцареллы'],
    ],
  },
  {
    id: 'top-legumes',
    kind: 'topping',
    categoryId: COMPOSER,
    priceCents: 150,
    kcal: 60,
    proteinG: 2,
    allergens: [],
    dietTags: [{ code: 'vegetarian' }, { code: 'vegan' }, { code: 'pork-free' }],
    text: [
      ['Légumes grillés', 'Courgette, poivron, aubergine'],
      ['Grilled vegetables', 'Zucchini, pepper, aubergine'],
      ['Овощи гриль', 'Цукини, перец, баклажан'],
    ],
  },
  {
    id: 'extra-parmesan',
    kind: 'extra',
    categoryId: COMPOSER,
    priceCents: 50,
    kcal: 40,
    proteinG: 4,
    allergens: contains('milk'),
    text: [
      ['Parmesan', 'Parmesan râpé'],
      ['Parmesan', 'Grated parmesan'],
      ['Пармезан', 'Тёртый пармезан'],
    ],
  },
  {
    id: 'extra-pain-ail',
    kind: 'extra',
    categoryId: COMPOSER,
    priceCents: 150,
    kcal: 150,
    proteinG: 3,
    allergens: contains('gluten', 'milk'),
    text: [
      ['Pain à l’ail', 'Deux tranches de pain à l’ail'],
      ['Garlic bread', 'Two slices of garlic bread'],
      ['Чесночный хлеб', 'Два ломтика чесночного хлеба'],
    ],
  },
  {
    id: 'drink-eau',
    kind: 'drink',
    categoryId: 'cat-boissons',
    priceCents: 150,
    kcal: 0,
    proteinG: 0,
    allergens: [],
    text: [
      ['Eau', 'Eau plate 50 cl'],
      ['Water', 'Still water 50 cl'],
      ['Вода', 'Негазированная вода 0,5 л'],
    ],
  },
  {
    id: 'drink-limonade',
    kind: 'drink',
    categoryId: 'cat-boissons',
    priceCents: 150,
    kcal: 90,
    proteinG: 0,
    text: [
      ['Limonade', 'Limonade 33 cl'],
      ['Lemonade', 'Lemonade 33 cl'],
      ['Лимонад', 'Лимонад 0,33 л'],
    ],
  },
  {
    id: 'drink-jus',
    kind: 'drink',
    categoryId: 'cat-boissons',
    priceCents: 200,
    kcal: 110,
    proteinG: 2,
    allergens: [],
    text: [
      ['Jus d’orange', 'Jus d’orange pressé 33 cl'],
      ['Orange juice', 'Pressed orange juice 33 cl'],
      ['Апельсиновый сок', 'Апельсиновый сок 0,33 л'],
    ],
  },
  {
    id: 'comp-classique',
    kind: 'composition',
    categoryId: 'cat-populaires',
    priceCents: 950,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'pasta-penne', quantity: 1 },
      { productId: 'sauce-tomate', quantity: 1 },
    ],
    text: [
      ['La Classique', 'Penne, tomate basilic'],
      ['The Classic', 'Penne, tomato basil'],
      ['Классика', 'Пенне, томат с базиликом'],
    ],
  },
  {
    id: 'comp-veggie',
    kind: 'composition',
    categoryId: 'cat-populaires',
    priceCents: 1000,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'pasta-spaghetti', quantity: 1 },
      { productId: 'sauce-pesto', quantity: 1 },
      { productId: 'top-legumes', quantity: 1 },
    ],
    text: [
      ['La Veggie', 'Spaghetti, pesto, légumes'],
      ['The Veggie', 'Spaghetti, pesto, vegetables'],
      ['Вегги', 'Спагетти, песто, овощи'],
    ],
  },
  {
    id: 'comp-proteinee',
    kind: 'composition',
    categoryId: 'cat-populaires',
    priceCents: 1300,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'pasta-complete', quantity: 1 },
      { productId: 'sauce-bolognaise', quantity: 1 },
      { productId: 'top-poulet', quantity: 1 },
    ],
    text: [
      ['La Protéinée', 'Complètes, bolognaise, poulet'],
      ['The Protein', 'Whole-wheat, bolognese, chicken'],
      ['Протеиновая', 'Цельнозерновые, болоньезе, курица'],
    ],
  },
  // Desserts (L31), en fin de liste pour garder l'ordre des produits existants.
  // Valeurs nutritionnelles fictives, estimées pour une portion.
  {
    id: 'dessert-tiramisu',
    kind: 'dessert',
    categoryId: DESSERTS,
    priceCents: 400,
    kcal: 340,
    proteinG: 6,
    allergens: contains('gluten', 'eggs', 'milk'),
    dietTags: [{ code: 'vegetarian' }, { code: 'pork-free' }],
    text: [
      ['Tiramisu', 'Mascarpone, biscuits imbibés de café, cacao'],
      ['Tiramisu', 'Mascarpone, coffee-soaked biscuits, cocoa'],
      ['Тирамису', 'Маскарпоне, печенье с кофе, какао'],
    ],
  },
  {
    // Gélatine : ni végétarienne ni garantie sans porc, donc aucune étiquette de régime
    id: 'dessert-panna-cotta',
    kind: 'dessert',
    categoryId: DESSERTS,
    priceCents: 350,
    kcal: 280,
    proteinG: 3,
    allergens: contains('milk'),
    text: [
      ['Panna cotta fruits rouges', 'Crème cuite à la gélatine, coulis de fruits rouges'],
      ['Red berry panna cotta', 'Set cream with gelatine, red berry coulis'],
      ['Панна-котта с ягодами', 'Сливки с желатином, соус из красных ягод'],
    ],
  },
  {
    // Deux pièces : le dessert à partager
    id: 'dessert-cannoli',
    kind: 'dessert',
    categoryId: DESSERTS,
    priceCents: 450,
    kcal: 660,
    proteinG: 15,
    allergens: contains('gluten', 'eggs', 'milk', 'tree-nuts'),
    dietTags: [{ code: 'vegetarian' }, { code: 'pork-free' }],
    text: [
      ['Cannoli à partager', 'Trois coques croustillantes, ricotta sucrée, pistaches ou chocolat'],
      ['Cannoli to share', 'Three crisp shells, sweet ricotta, pistachios or chocolate'],
      ['Канноли на компанию', 'Три хрустящие трубочки, сладкая рикотта, фисташки или шоколад'],
    ],
  },
  {
    // Le dessert riche en protéines (mode protéines)
    id: 'dessert-yaourt-grec',
    kind: 'dessert',
    categoryId: DESSERTS,
    priceCents: 350,
    kcal: 270,
    proteinG: 19,
    allergens: contains('milk', 'tree-nuts'),
    dietTags: [{ code: 'vegetarian' }, { code: 'pork-free' }],
    text: [
      ['Yaourt grec, miel et noix', 'Yaourt grec épais, miel, cerneaux de noix'],
      ['Greek yogurt, honey and walnuts', 'Thick Greek yogurt, honey, walnut halves'],
      ['Греческий йогурт с мёдом и орехами', 'Густой греческий йогурт, мёд, грецкие орехи'],
    ],
  },
  // Formules : un plat populaire, une boisson et un dessert, 1,50 € de moins qu'à l'unité.
  // Nutrition, allergènes et régimes se déduisent des éléments, comme pour les compositions.
  {
    id: 'menu-classique',
    kind: 'formula',
    categoryId: MENUS,
    priceCents: 1300,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'comp-classique', quantity: 1 },
      { productId: 'drink-limonade', quantity: 1 },
      { productId: 'dessert-panna-cotta', quantity: 1 },
    ],
    text: [
      ['Menu Classique', 'La Classique, limonade, panna cotta'],
      ['Classic meal', 'The Classic, lemonade, panna cotta'],
      ['Меню «Классика»', 'Классика, лимонад, панна-котта'],
    ],
  },
  {
    id: 'menu-veggie',
    kind: 'formula',
    categoryId: MENUS,
    priceCents: 1450,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'comp-veggie', quantity: 1 },
      { productId: 'drink-jus', quantity: 1 },
      { productId: 'dessert-tiramisu', quantity: 1 },
    ],
    text: [
      ['Menu Veggie', 'La Veggie, jus d’orange, tiramisu'],
      ['Veggie meal', 'The Veggie, orange juice, tiramisu'],
      ['Меню «Вегги»', 'Вегги, апельсиновый сок, тирамису'],
    ],
  },
  {
    id: 'menu-proteine',
    kind: 'formula',
    categoryId: MENUS,
    priceCents: 1650,
    kcal: 0,
    proteinG: 0,
    items: [
      { productId: 'comp-proteinee', quantity: 1 },
      { productId: 'drink-eau', quantity: 1 },
      { productId: 'dessert-yaourt-grec', quantity: 1 },
    ],
    text: [
      ['Menu Protéiné', 'La Protéinée, eau, yaourt grec'],
      ['Protein meal', 'The Protein, water, Greek yogurt'],
      ['Меню «Протеиновое»', 'Протеиновая, вода, греческий йогурт'],
    ],
  },
];

export const PRODUCT_SEED: Product[] = seeds.map((input, index) => product(index, input));
