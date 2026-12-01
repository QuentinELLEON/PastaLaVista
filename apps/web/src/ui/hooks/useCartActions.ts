import type { OrderLine, OrderLineInput, ProductDto } from '@pastalavista/shared';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { useDietaryGuard } from '../shared/DietaryConfirmation';
import { useAffinityChoice } from './AffinityObservation';

export function newLineId(): string {
  return crypto.randomUUID();
}

/** Actions de panier communes à la borne et au smartphone (aucune règle d'adaptation ici). */
export function useCartActions() {
  const { state, dispatch } = useSession();
  const catalog = useCatalog();

  const guard = useDietaryGuard(catalog);
  const choose = useAffinityChoice();
  function insert(lines: readonly OrderLineInput[]) {
    lines.forEach((line) => dispatch({ type: 'addLine', line: { ...line, id: newLineId() } }));
  }

  function addInputLines(lines: OrderLineInput[], onAdded?: () => void) {
    guard(lines, () => {
      insert(lines);
      onAdded?.();
    });
  }

  /** Produit prêt à commander (composition populaire ou boisson) : une portion. */
  function addProduct(product: ProductDto, onAdded?: () => void) {
    addInputLines([{ productId: product.id, quantity: 1, extraXl: false, options: [] }], () => {
      choose?.(product);
      onAdded?.();
    });
  }

  /** Commande habituelle du client reconnu : ses lignes sont copiées dans le panier. */
  function addUsualOrder(onAdded?: () => void) {
    const usual = state.customer?.usualOrder;
    if (!usual) return;
    addInputLines(usual.lines, () => {
      dispatch({ type: 'setMode', mode: usual.mode });
      onAdded?.();
    });
  }

  /** Démarre la composition d'une assiette pré-remplie (modifier une habituelle ou une suggestion). */
  function startPlateFrom(line: OrderLineInput) {
    const draft: OrderLine = { ...line, id: newLineId() };
    dispatch({ type: 'startPlateFromLine', line: draft, catalog });
  }

  return { addInputLines, addProduct, addUsualOrder, startPlateFrom };
}
