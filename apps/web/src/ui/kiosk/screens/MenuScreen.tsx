import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductDto } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { EMPTY_CART } from '../../../adaptation/rules/targetedHelp.data';
import { cartItemCount, cartTotals } from '../../../domain/cart/cart';
import {
  COMPOSE_CATEGORY_ID,
  POPULAR_CATEGORY_ID,
  menuCategories,
  productsOfCategory,
} from '../../../domain/catalog/catalog';
import { useSectionSensing } from '../../../sensing/interaction/InteractionContext';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { useOrderTotals } from '../../hooks/useOrderTotals';
import { dietaryIssue, productLine } from '../../../domain/catalog/dietary';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { AffinitySuggestions } from '../../shared/AffinitySuggestions';
import { AfterAddSuggestion } from '../../shared/AfterAddSuggestion';
import { suggestionWhyKey } from '../../shared/SuggestionOffer';
import { FOR_YOU_TAB_ID, useSuggestions } from '../../hooks/useSuggestions';
import { useAffinityStepBoundary } from '../../hooks/AffinityObservation';
import { sortByProtein } from '../../../suggestion/affinity';
import { useEndSession } from '../../hooks/useEndSession';
import { ProductPhoto } from '../../shared/ProductPhoto';
import { Button } from '../../shared/Button';
import { Icon } from '../../shared/Icon';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { itemCountLabel } from '../../shared/countLabels';
import { ProductTile } from '../../shared/ProductTile';
import { KioskLayout } from '../KioskLayout';
import { KIOSK_PATHS } from '../kioskPaths';
import { CartDock, CategoryRail, type RailEntry } from '../KioskParts';

const FAVORITES_ID = 'favorites';
const ICON_BY_CATEGORY = {
  'cat-composer': 'plus',
  'cat-populaires': 'star',
  'cat-boissons': 'drink',
  'cat-desserts': 'dessert',
  'cat-menus': 'menus',
} as const;

/**
 * Barre compacte du menu : nombre d'articles et total, remise acceptée comprise. Le détail des
 * lignes n'est montré qu'au récapitulatif avant paiement (L29).
 */
export function useCartDockProps() {
  const { state, t } = useSession();
  const { totals } = useOrderTotals();
  return {
    title: `${t('cart.title')} · ${itemCountLabel(cartItemCount(state.cart), state.language, t)}`,
    subtitle: (
      <NutritionBadge
        kcal={totals.kcal}
        proteinG={totals.proteinG}
        label={t('nutrition.totalOrder')}
      />
    ),
    totalLabel: t('cart.total'),
    totalValue: formatPrice(totals.totalCents, state.language),
  };
}

export function MenuScreen() {
  useStepBoundary('menu');
  const { state, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const { addProduct } = useCartActions();
  const dock = useCartDockProps();
  const endSession = useEndSession();
  // Même condition que sur l'accueil : un client connecté retrouve ses favoris (L30)
  const showFavorites =
    state.kioskLogin !== null ||
    (config.content.showUsualFirst && Boolean(state.customer?.recentOrders.length));
  // L'onglet « Pour vous » est ouvert à l'arrivée : les suggestions se voient d'emblée (L34)
  const [active, setActive] = useState<string>(FOR_YOU_TAB_ID);
  const forYouActive = active === FOR_YOU_TAB_ID;
  const forYou = useSuggestions('for-you', { enabled: forYouActive });

  const entries: RailEntry[] = [
    { id: FOR_YOU_TAB_ID, label: t('forYou.title'), icon: 'heart' },
    ...(showFavorites
      ? [{ id: FAVORITES_ID, label: t('favorites.title'), icon: 'star' as const }]
      : []),
    ...menuCategories(catalog).map((category) => ({
      id: category.id,
      label: category.name,
      icon: ICON_BY_CATEGORY[category.id as keyof typeof ICON_BY_CATEGORY] ?? ('menus' as const),
    })),
  ];

  function select(id: string) {
    if (id === COMPOSE_CATEGORY_ID) navigate(KIOSK_PATHS.compose);
    else if (id === FAVORITES_ID) navigate(KIOSK_PATHS.favorites);
    else setActive(id);
  }

  // Sur « Pour vous », chaque tuile dit pourquoi elle est là (le plat, jamais le client)
  const whyById = new Map(
    forYou.map((suggestion) => [suggestion.products[0]?.id, suggestionWhyKey(suggestion)]),
  );

  const tile = (product: ProductDto) => {
    const why = whyById.get(product.id);
    const totals = cartTotals(
      [{ id: 'p', productId: product.id, quantity: 1, extraXl: false, options: [] }],
      catalog,
    );
    return (
      <ProductTile
        key={product.id}
        name={product.name}
        description={product.description}
        priceLabel={formatPrice(product.priceCents, state.language)}
        art={<ProductPhoto productId={product.id} variant="cover" />}
        extra={
          <>
            {why ? <span className="suggestion-why">{t(why)}</span> : null}
            <NutritionBadge kcal={totals.kcal} proteinG={totals.proteinG} />
            <DietaryNotice
              issue={dietaryIssue(productLine(product.id), catalog.byId, state.dietaryFilters)}
            />
          </>
        }
        showAdd
        onClick={() =>
          addProduct(
            product,
            config.dialogue.journey === 'express' &&
              (active === POPULAR_CATEGORY_ID || forYouActive)
              ? () => navigate(KIOSK_PATHS.pay)
              : undefined,
          )
        }
      />
    );
  };

  const sectionRef = useSectionSensing(`menu:${active}`);
  useAffinityStepBoundary(`menu:${active}`);
  const choices = forYouActive
    ? forYou.flatMap((suggestion) => suggestion.products)
    : productsOfCategory(catalog, active);
  const products = state.proteinMode ? sortByProtein(choices, catalog) : choices;
  const activeName = forYouActive
    ? t('forYou.title')
    : catalog.categories.find((category) => category.id === active)?.name;

  return (
    <KioskLayout
      step="choose"
      nutrition="choice"
      rail={
        <CategoryRail
          entries={entries}
          activeId={active}
          ariaLabel={t('menu.categories')}
          onSelect={select}
        />
      }
      dock={
        <CartDock
          variant="cart"
          title={dock.title}
          announceTitle
          subtitle={dock.subtitle}
          totalLabel={dock.totalLabel}
          totalValue={dock.totalValue}
        >
          <Button variant="danger" onClick={() => endSession()}>
            {t('cart.cancel')}
          </Button>
          <Button
            variant="primary"
            className="k-dock__cta"
            disabled={state.cart.length === 0}
            data-sense-condition={state.cart.length === 0 ? EMPTY_CART : undefined}
            onClick={() => navigate('/kiosk/pay')}
          >
            {t('cart.pay')}
          </Button>
        </CartDock>
      }
    >
      <h1 className="k-title">{activeName}</h1>
      <AfterAddSuggestion variant="kiosk" />
      <AffinitySuggestions renderProduct={tile} showProduct={!forYouActive} />
      <div className="k-grid" ref={sectionRef}>
        {products.map((product) => tile(product))}
        {active === POPULAR_CATEGORY_ID || forYouActive ? (
          <ProductTile
            name={t('menu.composeTile')}
            description={t('menu.composeHint')}
            art={<Icon name="plus" size={96} strokeWidth={2.5} />}
            dashed
            onClick={() => navigate(KIOSK_PATHS.compose)}
          />
        ) : null}
      </div>
    </KioskLayout>
  );
}
