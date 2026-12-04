import { beforeAll, describe, expect, it } from 'vitest';
import type { OrderLine } from '@pastalavista/shared';
import { createContainer } from '../../api/src/composition-root';
import { JEREMY_ID, PAST_ORDER_SEED } from '../../api/src/infrastructure/seed/customers.seed';
import { SUGGESTION_POLICY } from '../src/adaptation/rules/suggestions.data';
import { buildCatalog, type Catalog } from '../src/domain/catalog/catalog';
import { EMPTY_DIETARY_FILTERS } from '../src/shared/dietary';
import { dietaryIssue, productLine } from '../src/domain/catalog/dietary';
import { dietarySuggestionFilter } from '../src/suggestion/dietaryFilter';
import { foodTendency } from '../src/usermodel/detectors/affinity';
import { engineForProteinMode } from '../src/suggestion/protein';
import type {
  Suggestion,
  SuggestionInput,
  SuggestionMode,
  SuggestionPlacement,
  SuggestionStrategyId,
} from '../src/suggestion/types';

/**
 * Suggestions adaptées au profil (L35), sur le vrai catalogue : chaque facette du modèle
 * utilisateur active une stratégie, et deux profils différents voient des suggestions différentes.
 */
let catalog: Catalog;

// Historique de Jérémy comme le charge l'application : l'habituelle, puis les plus récentes
const history: OrderLine[] = PAST_ORDER_SEED.filter((order) => order.customerId === JEREMY_ID)
  .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
  .flatMap((order) => order.lines);

beforeAll(async () => {
  const container = createContainer({
    policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
  });
  catalog = buildCatalog(
    await container.catalog.listProducts('fr'),
    await container.catalog.listCategories('fr'),
  );
});

const line = (id: string, productId: string): OrderLine => ({
  id,
  productId,
  quantity: 1,
  extraXl: false,
  options: [],
});

interface Options extends Partial<Omit<SuggestionInput, 'strategies'>> {
  strategies?: SuggestionStrategyId[];
  proteinMode?: boolean;
}

function suggest(
  placement: SuggestionPlacement,
  cart: OrderLine[],
  { strategies = [], proteinMode = false, mode = 'generic', ...rest }: Options = {},
): Suggestion[] {
  return engineForProteinMode(proteinMode, catalog).suggest({
    placement,
    policy: SUGGESTION_POLICY,
    mode: mode as SuggestionMode,
    catalog,
    cart,
    mandatoryFilters: [dietarySuggestionFilter(catalog, cart, EMPTY_DIETARY_FILTERS)],
    strategies: new Set(strategies),
    ...rest,
  });
}

const ids = (suggestions: Suggestion[]) =>
  suggestions.flatMap((suggestion) =>
    suggestion.products.length ? suggestion.products.map(({ id }) => id) : [suggestion.offerId],
  );
const plate = [line('l1', 'comp-classique')];
const plateAndDrink = [line('l1', 'comp-classique'), line('l2', 'drink-eau')];

describe('stratégie standard (aucune facette)', () => {
  it('Pour vous : populaires puis une découverte', () => {
    const forYou = suggest('for-you', []);
    expect(forYou.map(({ reason }) => reason)).toEqual([
      'popular',
      'popular',
      'popular',
      'discovery',
    ]);
    expect(forYou.every(({ strategy }) => strategy === 'standard')).toBe(true);
  });

  it('après un plat : une boisson ; avant de payer : un dessert', () => {
    expect(suggest('after-add', plate, { targetLineId: 'l1' })[0]?.reason).toBe(
      'complementary-drink',
    );
    expect(suggest('checkout', plateAndDrink)[0]?.reason).toBe('complementary-dessert');
  });
});

describe('habitué (identité)', () => {
  const regular = { strategies: ['regular' as const], history };

  it('Pour vous : ses plats déjà commandés en tête', () => {
    const forYou = suggest('for-you', [], regular);
    expect(forYou.slice(0, 2).map(({ reason }) => reason)).toEqual(['reorder', 'reorder']);
    expect(ids(forYou.slice(0, 2)).sort()).toEqual(['comp-classique', 'comp-proteinee']);
  });

  it('après un plat : ce qu’il ajoute d’habitude', () => {
    const [afterAdd] = suggest('after-add', plate, { ...regular, targetLineId: 'l1' });
    expect(afterAdd?.reason).toBe('usual-addon');
    expect(afterAdd?.products[0]?.id).toBe('extra-parmesan');
  });

  it('avant de payer : une seule suggestion au plus', () => {
    expect(suggest('checkout', plateAndDrink, regular).length).toBeLessThanOrEqual(1);
  });
});

describe('intérêt protéines (nutrition)', () => {
  const protein = { strategies: ['protein' as const] };

  it('Pour vous : la composition la plus protéinée en tête', () => {
    const [first] = suggest('for-you', [], protein);
    expect(first?.reason).toBe('protein-rich');
    expect(first?.products[0]?.id).toBe('comp-proteinee');
  });

  it('après un plat : la garniture la plus protéinée', () => {
    const [afterAdd] = suggest('after-add', plate, { ...protein, targetLineId: 'l1' });
    expect(afterAdd?.products[0]?.id).toBe('top-poulet');
  });

  it('avant de payer : le dessert le plus protéiné', () => {
    expect(suggest('checkout', plateAndDrink, protein)[0]?.products[0]?.id).toBe(
      'dessert-yaourt-grec',
    );
  });
});

describe('guidé ou autre langue (accompagnement)', () => {
  const guided = { strategies: ['guided' as const], mode: 'need-based' as const };

  it('Pour vous : trois plats emblématiques, expliqués', () => {
    const forYou = suggest('for-you', [], guided);
    expect(forYou).toHaveLength(3);
    expect(forYou.every(({ reason }) => reason === 'signature')).toBe(true);
  });

  it('un seul choix après un plat, aucune pression au paiement', () => {
    const afterAdd = suggest('after-add', plate, { ...guided, targetLineId: 'l1' });
    expect(afterAdd.flatMap(({ products }) => products)).toHaveLength(1);
    expect(suggest('checkout', plateAndDrink, guided)).toEqual([]);
  });
});

describe('accompagné (groupe)', () => {
  const group = { strategies: ['group' as const] };

  it('Pour vous : de quoi varier', () => {
    expect(suggest('for-you', [plate[0]!], group)[0]?.reason).toBe('variety');
  });

  it('une boisson pour chacun tant qu’il en manque', () => {
    const twoPlates = [line('l1', 'comp-classique'), line('l2', 'comp-veggie')];
    const twoPlatesOneDrink = [...twoPlates, line('l3', 'drink-eau')];
    expect(suggest('after-add', twoPlates, { ...group, targetLineId: 'l2' })[0]?.reason).toBe(
      'drink-for-each',
    );
    expect(suggest('checkout', twoPlatesOneDrink, group)[0]?.reason).toBe('drink-for-each');
  });

  it('avant de payer : l’offre duo en premier', () => {
    const [first] = suggest('checkout', plateAndDrink, { ...group, groupOffer: 'duo' });
    expect(first?.reason).toBe('group-offer');
  });
});

describe('tendance (affinités, D4)', () => {
  const vegetarian = { strategies: ['tendency' as const], tendency: 'vegetarian' as const };

  it('Pour vous et après un plat : la même tendance', () => {
    const [first] = suggest('for-you', [], vegetarian);
    expect(first?.reason).toBe('tendency');
    const tendencies = suggest('for-you', [], vegetarian)
      .filter(({ reason }) => reason === 'tendency')
      .flatMap(({ products }) => products.map((product) => foodTendency(product, catalog.byId)));
    expect(new Set(tendencies)).toEqual(new Set(['vegetarian']));
    const [afterAdd] = suggest('after-add', plate, { ...vegetarian, targetLineId: 'l1' });
    expect(afterAdd?.reason).toBe('matching-topping');
  });
});

describe('pressé (réservé à #23)', () => {
  it('une suggestion en un appui, aucune ensuite', () => {
    const hurried = { strategies: ['hurried' as const] };
    expect(suggest('for-you', [], hurried)).toHaveLength(1);
    expect(suggest('after-add', plate, { ...hurried, targetLineId: 'l1' })).toEqual([]);
    expect(suggest('checkout', plateAndDrink, hurried)).toEqual([]);
  });
});

describe('stratégies combinées', () => {
  it('habitué accompagné : ses plats en tête, l’offre duo au paiement', () => {
    const options = { strategies: ['regular', 'group'] as SuggestionStrategyId[], history };
    expect(suggest('for-you', [], options)[0]?.reason).toBe('reorder');
    const checkout = suggest('checkout', plateAndDrink, { ...options, groupOffer: 'duo' });
    expect(checkout.map(({ reason }) => reason)).toEqual(['group-offer']);
  });

  it('guidé et protéines : une seule garniture, la plus protéinée, rien au paiement', () => {
    const options = {
      strategies: ['guided', 'protein'] as SuggestionStrategyId[],
      mode: 'need-based' as const,
    };
    const afterAdd = suggest('after-add', plate, { ...options, targetLineId: 'l1' });
    expect(ids(afterAdd)).toEqual(['top-poulet']);
    expect(suggest('checkout', plateAndDrink, options)).toEqual([]);
  });

  it('les filtres alimentaires passent avant toute stratégie', () => {
    const filters = { ...EMPTY_DIETARY_FILTERS, avoidedAllergens: ['milk' as const] };
    const all: SuggestionStrategyId[] = ['group', 'protein', 'tendency', 'regular'];
    for (const placement of ['for-you', 'after-add', 'checkout'] as const) {
      const suggestions = engineForProteinMode(false, catalog).suggest({
        placement,
        policy: SUGGESTION_POLICY,
        mode: 'generic',
        catalog,
        cart: plate,
        mandatoryFilters: [dietarySuggestionFilter(catalog, plate, filters)],
        strategies: new Set(all),
        history,
        tendency: 'meat',
        targetLineId: 'l1',
      });
      for (const product of suggestions.flatMap(({ products }) => products)) {
        expect(dietaryIssue(productLine(product.id), catalog.byId, filters)).toBeNull();
      }
    }
  });
});
