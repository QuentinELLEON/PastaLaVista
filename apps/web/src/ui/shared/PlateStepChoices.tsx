import { XL_SURCHARGE_CENTS, type ProductDto, type UiConfig } from '@pastalavista/shared';
import type { Catalog } from '../../domain/catalog/catalog';
import { productsOfKind } from '../../domain/catalog/catalog';
import { dietaryIssue, productLine } from '../../domain/catalog/dietary';
import { setQuantity, type PlateDraft, type PlateStep } from '../../domain/cart/plate';
import { formatPrice, formatSurcharge } from '../../shared/format';
import { useSession } from '../../state/SessionProvider';
import { ProductPhoto } from './ProductPhoto';
import { NutritionBadge } from './NutritionBadge';
import { PastaArt } from './KitchenArt';
import { OptionRow } from './OptionRow';
import { ProductTile } from './ProductTile';
import { DietaryNotice } from './DietaryNotice';
import { useDietaryGuard } from './DietaryConfirmation';
import { useAffinityChoice } from '../hooks/AffinityObservation';
import { sortByProtein } from '../../suggestion/affinity';

interface Props {
  step: PlateStep;
  plate: PlateDraft;
  catalog: Catalog;
  config: UiConfig;
  onPatch: (patch: Partial<PlateDraft>) => void;
  sectionRef?: (element: Element | null) => void;
  /** Force la liste en colonne (smartphone) quelle que soit la configuration. */
  forceRows?: boolean;
}

const KIND_BY_STEP = {
  pasta: 'pasta',
  sauce: 'sauce',
  toppings: 'topping',
  extras: 'extra',
} as const;
const ART_SIZE_ROW = 76;
const ART_SIZE_PHONE_ROW = 48;

const XL_DEFAULT_PHOTO_ID = 'pasta-penne';

function XlOption({
  plate,
  catalog,
  onPatch,
  artSize,
}: Pick<Props, 'plate' | 'catalog' | 'onPatch'> & { artSize: number }) {
  const { state, t } = useSession();
  const pasta = plate.pastaId ? catalog.byId.get(plate.pastaId) : undefined;
  const nutrition =
    pasta && pasta.xlKcal !== null && pasta.xlProteinG !== null
      ? { kcal: pasta.xlKcal, proteinG: pasta.xlProteinG, slowCarbs: pasta.isSlowCarb }
      : undefined;
  return (
    <OptionRow
      name={t('compose.xl')}
      priceLabel={t('compose.xlHint', {
        price: formatSurcharge(XL_SURCHARGE_CENTS, state.language),
      })}
      art={<ProductPhoto productId={plate.pastaId ?? XL_DEFAULT_PHOTO_ID} size={artSize} />}
      nutrition={nutrition}
      selected={plate.extraXl}
      onSelect={() => onPatch({ extraXl: !plate.extraXl })}
    />
  );
}

/**
 * Choix d'une étape de composition, partagé par la borne et le smartphone.
 * Tuiles (IHM standard de la borne) ou lignes larges avec quantité et nutrition (guidé, smartphone).
 * Les garnitures sont toujours en lignes : on y règle les portions et on compare les protéines.
 */
export function PlateStepChoices({
  step,
  plate,
  catalog,
  config,
  onPatch,
  forceRows,
  sectionRef,
}: Props) {
  const { state, t } = useSession();
  const locale = state.language;
  const guard = useDietaryGuard(catalog);
  const recordChoice = useAffinityChoice();
  const choices = productsOfKind(catalog, KIND_BY_STEP[step]);
  const products = state.proteinMode ? sortByProtein(choices, catalog, plate.extraXl) : choices;
  const isToppings = step === 'toppings';
  const asRows = forceRows || isToppings || config.presentation.optionStyle === 'rows';
  const rowArtSize = forceRows ? ART_SIZE_PHONE_ROW : ART_SIZE_ROW;
  const isMulti = isToppings || step === 'extras';
  const showDescription = config.content.showDescriptions || Boolean(forceRows);
  const descriptionOf = (product: ProductDto) =>
    showDescription ||
    product.allergens.some(({ code, presence }) => code === 'gluten' && presence === 'may-contain')
      ? product.description
      : undefined;

  const quantityOf = (product: ProductDto): number =>
    (step === 'toppings' ? plate.toppings : plate.extras)[product.id] ?? 0;
  const notice = (product: ProductDto) => (
    <DietaryNotice
      issue={dietaryIssue(productLine(product.id), catalog.byId, state.dietaryFilters)}
    />
  );

  function choose(product: ProductDto, next?: number) {
    const wanted = next ?? (quantityOf(product) > 0 ? 0 : 1);
    const apply = () => {
      if (step === 'pasta') onPatch({ pastaId: product.id });
      else if (step === 'sauce') onPatch({ sauceId: product.id });
      else if (step === 'toppings')
        onPatch({ toppings: setQuantity(plate.toppings, product.id, wanted) });
      else onPatch({ extras: setQuantity(plate.extras, product.id, wanted) });
    };
    if (isMulti && wanted <= quantityOf(product)) apply();
    else
      guard([productLine(product.id)], () => {
        apply();
        recordChoice?.(product);
      });
  }

  const isSelected = (product: ProductDto): boolean =>
    step === 'pasta'
      ? plate.pastaId === product.id
      : step === 'sauce'
        ? plate.sauceId === product.id
        : quantityOf(product) > 0;

  // Les pâtes affichent leur prix de base, les autres choix un supplément (par portion pour les garnitures)
  function priceLabel(product: ProductDto): string {
    if (step === 'pasta') return formatPrice(product.priceCents, locale);
    if (step === 'sauce' && product.priceCents === 0) return t('compose.included');
    const surcharge = formatSurcharge(product.priceCents, locale);
    return isToppings && surcharge ? t('compose.perPortion', { price: surcharge }) : surcharge;
  }

  if (asRows) {
    return (
      <div className="k-stack" role="group" data-compose-step={step} ref={sectionRef}>
        {products.map((product) => (
          <OptionRow
            key={product.id}
            name={product.name}
            description={descriptionOf(product)}
            priceLabel={priceLabel(product)}
            notice={notice(product)}
            art={
              step === 'pasta' ? (
                <PastaArt id={product.id} />
              ) : (
                <ProductPhoto productId={product.id} size={rowArtSize} />
              )
            }
            selected={isSelected(product)}
            nutrition={{
              kcal: product.kcal,
              proteinG: product.proteinG,
              slowCarbs: product.isSlowCarb,
            }}
            onSelect={isMulti ? undefined : () => choose(product)}
            quantity={isMulti ? quantityOf(product) : undefined}
            onQuantityChange={isMulti ? (next) => choose(product, next) : undefined}
            decreaseLabel={t('compose.qtyMinus', { name: product.name })}
            increaseLabel={t('compose.qtyPlus', { name: product.name })}
          />
        ))}
        {step === 'pasta' ? (
          <XlOption plate={plate} catalog={catalog} onPatch={onPatch} artSize={rowArtSize} />
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div
        className="k-grid k-grid--compact"
        role="group"
        data-compose-step={step}
        ref={sectionRef}
      >
        {products.map((product) => (
          <ProductTile
            key={product.id}
            name={product.name}
            description={descriptionOf(product)}
            priceLabel={priceLabel(product)}
            art={<ProductPhoto productId={product.id} variant="cover" />}
            selected={isSelected(product)}
            extra={
              <>
                <NutritionBadge
                  kcal={product.kcal}
                  proteinG={product.proteinG}
                  slowCarbs={product.isSlowCarb}
                />
                {notice(product)}
              </>
            }
            onClick={() => choose(product)}
          />
        ))}
      </div>
      {step === 'pasta' ? (
        <XlOption plate={plate} catalog={catalog} onPatch={onPatch} artSize={rowArtSize} />
      ) : null}
    </>
  );
}
