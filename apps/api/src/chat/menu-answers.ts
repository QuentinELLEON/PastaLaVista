import {
  ALLERGEN_CODES,
  computeAllergens,
  computeTotals,
  indexProducts,
  isBundleKind,
  type ChatSuggestionDto,
  type Locale,
  type OrderLineInput,
  type ProductAllergen,
  type ProductDto,
  type ProductIndex,
} from '@pastalavista/shared';
import { CHAT_TEXTS } from './chat-texts';
import type { Question } from './menu-words';
import type { Candidate } from './plate-candidates';

export interface Answer {
  text: string;
  suggestions?: ChatSuggestionDto[];
}

export type Diet = 'glutenFree' | 'vegetarian';

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

const byId = (products: ProductDto[]) => new Map(products.map((p) => [p.id, p]));

/** Phrase sur les allergènes d'un produit. L'absence d'une mention n'est jamais une garantie. */
function describeAllergens(
  product: ProductDto,
  asked: ProductAllergen['code'][],
  products: ReadonlyMap<string, ProductDto>,
  locale: Locale,
): string {
  const texts = CHAT_TEXTS[locale];
  const declaration = computeAllergens({ productId: product.id, options: [] }, products);
  const relevant = declaration.allergens.filter(
    ({ code }) => !asked.length || asked.includes(code),
  );
  const names = (codes: ProductAllergen['code'][]) =>
    codes.map((code) => texts.allergen[code]).join(', ');
  const present = (presence: ProductAllergen['presence']) =>
    relevant.filter((a) => a.presence === presence).map((a) => a.code);

  const parts: string[] = [];
  const contains = present('contains');
  const mayContain = present('may-contain');
  if (contains.length) parts.push(fill(texts.contains, { list: names(contains) }));
  if (mayContain.length) parts.push(fill(texts.mayContain, { list: names(mayContain) }));
  if (declaration.allergenStatus === 'unknown') parts.push(texts.unknownAllergens);
  else {
    const missing = asked.filter((code) => !relevant.some((a) => a.code === code));
    if (missing.length) parts.push(fill(texts.notListed, { list: names(missing) }));
    else if (!relevant.length) parts.push(texts.noneDeclared);
  }
  return `${product.name} — ${parts.join(' ; ')}.`;
}

/** Sans produit cité : ceux qui déclarent l'allergène, puis ceux dont la déclaration manque. */
function listByAllergen(
  asked: ProductAllergen['code'][],
  products: ProductDto[],
  locale: Locale,
): string[] {
  const texts = CHAT_TEXTS[locale];
  const base = products.filter((p) => !isBundleKind(p.kind));
  const lines = ALLERGEN_CODES.filter((code) => asked.includes(code)).map((code) => {
    const declaring = base.filter((p) => p.allergens.some((a) => a.code === code));
    const list = declaring.map((p) => p.name).join(', ') || texts.noProduct;
    return fill(texts.declaredBy, { allergen: texts.allergen[code], list });
  });
  const unknown = base.filter((p) => p.allergenStatus === 'unknown').map((p) => p.name);
  if (unknown.length) lines.push(fill(texts.unknownFor, { list: unknown.join(', ') }));
  return lines;
}

export function allergenAnswer(question: Question, products: ProductDto[], locale: Locale): Answer {
  const texts = CHAT_TEXTS[locale];
  const index = byId(products);
  let lines: string[];
  if (question.products.length) {
    lines = question.products.map((p) => describeAllergens(p, question.allergens, index, locale));
  } else if (question.allergens.length) {
    lines = listByAllergen(question.allergens, products, locale);
  } else {
    lines = [texts.whichAllergen];
  }
  return { text: [...lines, texts.askStaff].join('\n') };
}

function isVegetarian(productId: string, products: ReadonlyMap<string, ProductDto>): boolean {
  const product = products.get(productId);
  if (!product) return false;
  if (product.dietTags.some((tag) => tag.code === 'vegetarian')) return true;
  const items = product.compositionItems;
  return (
    isBundleKind(product.kind) &&
    items.length > 0 &&
    items.every((item) => isVegetarian(item.productId, products))
  );
}

/** « Sans gluten » : recette sans ingrédient qui en contient, déclaration complète exigée. */
export function matchesDiets(
  line: OrderLineInput,
  diets: Diet[],
  products: ReadonlyMap<string, ProductDto>,
): boolean {
  if (diets.includes('glutenFree')) {
    const { allergens, allergenStatus } = computeAllergens(line, products);
    const gluten = allergens.some((a) => a.code === 'gluten' && a.presence === 'contains');
    if (allergenStatus !== 'declared' || gluten) return false;
  }
  if (!diets.includes('vegetarian')) return true;
  return [line.productId, ...line.options.map((o) => o.productId)].every((id) =>
    isVegetarian(id, products),
  );
}

export function dietIntro(diets: Diet[], locale: Locale): string {
  return diets.map((diet) => CHAT_TEXTS[locale].diet[diet]).join('\n');
}

/** « Le pesto est-il végétarien ? » : ce que dit le catalogue, produit par produit. */
export function vegetarianAnswer(
  named: ProductDto[],
  products: ProductDto[],
  locale: Locale,
): Answer {
  const texts = CHAT_TEXTS[locale];
  const index = byId(products);
  const lines = named.map((p) => {
    const state = isVegetarian(p.id, index) ? texts.vegetarianYes : texts.vegetarianUnconfirmed;
    return `${p.name} : ${state}.`;
  });
  return { text: [...lines, texts.askStaff].join('\n') };
}

/** Une assiette si des pâtes sont citées avec leur garniture ; sinon une ligne par produit. */
export function dishEntries(named: ProductDto[], index: ProductIndex) {
  const pastas = named.filter((p) => p.kind === 'pasta');
  const addOns = named.filter((p) => ['sauce', 'topping', 'extra'].includes(p.kind));
  const plate = pastas.length === 1 ? [...pastas, ...addOns] : [];
  const groups = [
    ...(plate.length ? [plate] : []),
    ...named.filter((p) => !plate.includes(p)).map((p) => [p]),
  ];
  return groups.map((group) => {
    const [base, ...options] = group as [ProductDto, ...ProductDto[]];
    const line: OrderLineInput = {
      productId: base.id,
      quantity: 1,
      extraXl: false,
      options: options.map((o) => ({ productId: o.id, quantity: 1 })),
    };
    const title = group.map((p) => p.name).join(', ');
    return { kind: base.kind, title, line, totals: computeTotals([line], index) };
  });
}

export function calorieAnswer(named: ProductDto[], products: ProductDto[], locale: Locale): Answer {
  const texts = CHAT_TEXTS[locale];
  const entries = dishEntries(named, indexProducts(products));
  return {
    text: entries
      .map(({ title, totals }) => fill(texts.caloriesOf, { title, kcal: String(totals.kcal) }))
      .join('\n'),
    // Seul un plat peut être ajouté au panier depuis une carte
    suggestions: entries
      .filter(({ kind }) => kind === 'pasta' || isBundleKind(kind))
      .map(({ title, line, totals }, i) => ({
        id: `suggestion-${i + 1}`,
        title,
        lines: [line],
        totals,
      })),
  };
}

/** Une proposition par couple pâtes et sauce : des choix réellement différents. */
export function pickDistinctPlates(candidates: Candidate[], count: number): Candidate[] {
  const seen = new Set<string>();
  return candidates
    .filter(({ line }) => {
      const key = `${line.productId}/${line.options[0]?.productId ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, count);
}
