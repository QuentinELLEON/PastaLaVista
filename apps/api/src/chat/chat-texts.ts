import type { Locale, ProductAllergen } from '@pastalavista/shared';
import type { Diet } from './menu-answers';

// Réponses du chatbot à règles. Les textes russes sont à faire relire par un locuteur natif.

export interface ChatTexts {
  greeting: string;
  recommend: string;
  menu: string;
  callStaff: string;
  fallback: string;
  budgetTooLow: string;
  /** Réponse à une demande d'affichage, puis à un besoin deviné. */
  adjustDisplay: string;
  proposeDisplay: string;
  payment: string;
  allergen: Record<ProductAllergen['code'], string>;
  /** Morceaux d'une réponse sur les allergènes ; « {list} » et « {allergen} » sont remplacés. */
  contains: string;
  mayContain: string;
  notListed: string;
  noneDeclared: string;
  unknownAllergens: string;
  declaredBy: string;
  unknownFor: string;
  noProduct: string;
  whichAllergen: string;
  askStaff: string;
  diet: Record<Diet, string>;
  noDietMatch: string;
  vegetarianYes: string;
  vegetarianUnconfirmed: string;
  caloriesOf: string;
  caloriesPopular: string;
}

export const CHAT_TEXTS: Record<Locale, ChatTexts> = {
  fr: {
    greeting:
      'Bonjour ! Dites-moi ce dont vous avez envie (sucres lents, protéines, budget) et je vous propose un plat.',
    recommend: 'Voici ce que je vous propose :',
    menu: 'Voici nos plats populaires. Vous pouvez aussi composer votre assiette.',
    callStaff: "D'accord, j'appelle un employé. Il arrive dans un instant.",
    fallback:
      'Je ne peux vous aider que sur notre menu. Essayez par exemple : « beaucoup de sucres lents et de protéines » ou « moins de 12 € ».',
    budgetTooLow: "Je n'ai rien dans ce budget. Voici notre option la moins chère :",
    adjustDisplay: 'C’est noté pour l’affichage.',
    proposeDisplay: 'Je peux adapter l’écran pour vous.',
    payment:
      'Le paiement ne se fait pas sur ce téléphone : préparez votre commande ici, puis payez à la borne avec son code, par carte, paiement mobile ou en espèces au comptoir.',
    allergen: {
      gluten: 'gluten',
      crustaceans: 'crustacés',
      eggs: 'œufs',
      fish: 'poissons',
      peanuts: 'arachides',
      soy: 'soja',
      milk: 'lait',
      'tree-nuts': 'fruits à coque',
      celery: 'céleri',
      mustard: 'moutarde',
      sesame: 'sésame',
      sulphites: 'sulfites',
      lupin: 'lupin',
      molluscs: 'mollusques',
    },
    contains: 'contient : {list}',
    mayContain: 'traces possibles : {list}',
    notListed: 'non mentionné dans sa déclaration : {list}',
    noneDeclared: 'aucun allergène déclaré au catalogue',
    unknownAllergens: 'informations sur les allergènes incomplètes',
    declaredBy: 'Déclarent « {allergen} » (présence ou traces) : {list}.',
    unknownFor: 'Informations incomplètes pour : {list}.',
    noProduct: 'aucun produit',
    whichAllergen: 'Indiquez-moi le plat ou l’allergène qui vous intéresse.',
    askStaff: 'En cas d’allergie ou de doute, demandez à un employé (écrivez « employé »).',
    diet: {
      glutenFree:
        'Recettes sans ingrédient contenant du gluten ; des traces restent possibles. En cas d’allergie ou de maladie cœliaque, demandez à un employé.',
      vegetarian: 'Plats indiqués végétariens au catalogue :',
    },
    noDietMatch: 'Je n’ai aucun plat confirmé pour cette demande. Demandez à un employé.',
    vegetarianYes: 'indiqué végétarien au catalogue',
    vegetarianUnconfirmed: 'pas indiqué comme végétarien au catalogue',
    caloriesOf: '{title} : {kcal} kcal (portion normale).',
    caloriesPopular: 'Voici nos plats populaires et leurs calories. Citez un plat pour son détail.',
  },
  en: {
    greeting:
      'Hello! Tell me what you need (slow carbs, protein, budget) and I will suggest a dish.',
    recommend: 'Here is what I suggest:',
    menu: 'Here are our popular dishes. You can also build your own plate.',
    callStaff: 'Sure, I am calling a staff member. They will be with you shortly.',
    fallback:
      'I can only help with our menu. Try for example: "lots of slow carbs and protein" or "under 12 €".',
    budgetTooLow: 'I have nothing within that budget. Here is our cheapest option:',
    adjustDisplay: 'Noted for the display.',
    proposeDisplay: 'I can adapt the screen for you.',
    payment:
      'You cannot pay on this phone: prepare your order here, then pay at the kiosk with its code, by card, mobile payment, or cash at the counter.',
    allergen: {
      gluten: 'gluten',
      crustaceans: 'crustaceans',
      eggs: 'eggs',
      fish: 'fish',
      peanuts: 'peanuts',
      soy: 'soy',
      milk: 'milk',
      'tree-nuts': 'tree nuts',
      celery: 'celery',
      mustard: 'mustard',
      sesame: 'sesame',
      sulphites: 'sulphites',
      lupin: 'lupin',
      molluscs: 'molluscs',
    },
    contains: 'contains: {list}',
    mayContain: 'may contain: {list}',
    notListed: 'not mentioned in its declaration: {list}',
    noneDeclared: 'no allergen declared in the catalogue',
    unknownAllergens: 'incomplete allergen information',
    declaredBy: 'Declaring “{allergen}” (present or traces): {list}.',
    unknownFor: 'Incomplete information for: {list}.',
    noProduct: 'no item',
    whichAllergen: 'Tell me which dish or allergen you are asking about.',
    askStaff: 'If you have an allergy or any doubt, ask a staff member (type “staff”).',
    diet: {
      glutenFree:
        'Recipes without gluten-containing ingredients; traces are still possible. If you are allergic or coeliac, ask a staff member.',
      vegetarian: 'Dishes marked vegetarian in the catalogue:',
    },
    noDietMatch: 'I have no confirmed dish for this request. Please ask a staff member.',
    vegetarianYes: 'marked vegetarian in the catalogue',
    vegetarianUnconfirmed: 'not marked as vegetarian in the catalogue',
    caloriesOf: '{title}: {kcal} kcal (regular portion).',
    caloriesPopular: 'Here are our popular dishes and their calories. Name a dish for details.',
  },
  ru: {
    greeting:
      'Здравствуйте! Расскажите, чего вам хочется (медленные углеводы, белок, бюджет), и я подберу блюдо.',
    recommend: 'Вот что я предлагаю:',
    menu: 'Вот наши популярные блюда. Вы также можете составить своё блюдо.',
    callStaff: 'Хорошо, зову сотрудника. Он подойдёт через минуту.',
    fallback:
      'Я могу помочь только с нашим меню. Например: «много медленных углеводов и белка» или «до 12 €».',
    budgetTooLow: 'В этот бюджет ничего не входит. Вот самый недорогой вариант:',
    adjustDisplay: 'Принято, меняю экран.',
    proposeDisplay: 'Могу настроить экран для вас.',
    payment:
      'На телефоне оплатить нельзя: соберите заказ здесь, затем оплатите его по коду в киоске картой, мобильным платежом или наличными на кассе.',
    allergen: {
      gluten: 'глютен',
      crustaceans: 'ракообразные',
      eggs: 'яйца',
      fish: 'рыба',
      peanuts: 'арахис',
      soy: 'соя',
      milk: 'молоко',
      'tree-nuts': 'орехи',
      celery: 'сельдерей',
      mustard: 'горчица',
      sesame: 'кунжут',
      sulphites: 'сульфиты',
      lupin: 'люпин',
      molluscs: 'моллюски',
    },
    contains: 'содержит: {list}',
    mayContain: 'возможны следы: {list}',
    notListed: 'не указано в декларации: {list}',
    noneDeclared: 'в каталоге аллергены не заявлены',
    unknownAllergens: 'данные об аллергенах неполные',
    declaredBy: 'Заявляют «{allergen}» (состав или следы): {list}.',
    unknownFor: 'Данные неполные для: {list}.',
    noProduct: 'ни одного продукта',
    whichAllergen: 'Напишите, какое блюдо или аллерген вас интересует.',
    askStaff: 'Если у вас аллергия или есть сомнения, спросите сотрудника (напишите «сотрудник»).',
    diet: {
      glutenFree:
        'Рецепты без ингредиентов с глютеном; следы всё же возможны. При аллергии или целиакии спросите сотрудника.',
      vegetarian: 'Блюда, отмеченные в каталоге как вегетарианские:',
    },
    noDietMatch: 'У меня нет подтверждённого блюда по этому запросу. Спросите сотрудника.',
    vegetarianYes: 'отмечено в каталоге как вегетарианское',
    vegetarianUnconfirmed: 'не отмечено в каталоге как вегетарианское',
    caloriesOf: '{title}: {kcal} ккал (обычная порция).',
    caloriesPopular:
      'Вот наши популярные блюда и их калорийность. Назовите блюдо для подробностей.',
  },
};

/** Mots-clés par besoin et par langue (minuscules, correspondance par inclusion). */
export const KEYWORDS = {
  callStaff: [
    'employé',
    'employe',
    'personnel',
    'humain',
    'staff',
    'human',
    'person',
    'сотрудник',
    'человек',
    'персонал',
  ],
  menu: ['menu', 'carte', 'меню'],
  greeting: ['bonjour', 'salut', 'bonsoir', 'hello', 'hi ', 'hey', 'привет', 'здравствуй'],
  slowCarbs: [
    'sucre lent',
    'sucres lents',
    'glucide',
    'complet',
    'complèt',
    'slow carb',
    'complex carb',
    'whole',
    'медленн',
    'сложн',
    'цельнозерн',
  ],
  protein: ['protéine', 'proteine', 'protein', 'muscle', 'белк', 'белок', 'протеин'],
  budget: [
    'budget',
    'pas cher',
    'moins de',
    'économique',
    'under',
    'below',
    'less than',
    'cheap',
    'до ',
    'дешев',
    'бюджет',
  ],
} as const;
