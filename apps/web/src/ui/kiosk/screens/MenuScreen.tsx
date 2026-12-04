import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductDto } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { EMPTY_CART } from '../../../adaptation/rules/targetedHelp.data';
import { cartItemCount, cartTotals } from '../../../domain/cart/cart';
import {
  COMPOSE_CATEGORY_ID,
  DRINKS_CATEGORY_ID,
  POPULAR_CATEGORY_ID,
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
  const showFavorites =
    config.content.showUsualFirst && Boolean(state.customer?.recentOrders.length);
  const [active, setActive] = useState<string>(POPULAR_CATEGORY_ID);

  const entries: RailEntry[] = [
    ...(showFavorites
      ? [{ id: FAVORITES_ID, label: t('favorites.title'), icon: 'star' as const }]
      : []),
    ...catalog.categories.map((category) => ({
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

  const tile = (product: ProductDto) => {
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
            config.dialogue.journey === 'express' && active === POPULAR_CATEGORY_ID
              ? () => navigate(KIOSK_PATHS.pay)
              : undefined,
          )
        }
      />
    );
  };

  const sectionRef = useSectionSensing(`menu:${active}`);
  useAffinityStepBoundary(`menu:${active}`);
  const choices = productsOfCategory(catalog, active);
  const products = state.proteinMode ? sortByProtein(choices, catalog) : choices;
  const activeName = catalog.categories.find((category) => category.id === active)?.name;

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
      <AffinitySuggestions renderProduct={tile} />
      <div className="k-grid" ref={sectionRef}>
        {products.map(tile)}
        {active === POPULAR_CATEGORY_ID ? (
          <ProductTile
            name={t('menu.composeTile')}
            description={t('menu.composeHint')}
            art={<Icon name="plus" size={96} strokeWidth={2.5} />}
            dashed
            onClick={() => navigate(KIOSK_PATHS.compose)}
          />
        ) : null}
      </div>
      {products.length === 0 && active !== POPULAR_CATEGORY_ID && active !== DRINKS_CATEGORY_ID ? (
        <section className="card k-stack k-empty">
          <p role="status">{t('menu.empty')}</p>
          <Button variant="primary" onClick={() => setActive(POPULAR_CATEGORY_ID)}>
            {t('menu.showPopular')}
          </Button>
        </section>
      ) : null}
    </KioskLayout>
  );
}
