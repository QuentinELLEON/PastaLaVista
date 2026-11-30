import { INITIAL_SESSION, type SessionState } from '../../domain/session/session';
import type { PlateDraft } from '../../domain/cart/plate';

export interface SelectionChange {
  kind: 'added' | 'removed' | 'revisit';
  itemId: string;
}

/** Choix uniques déjà faits dans l'assiette en cours, pour reconnaître un retour sur un choix. */
export type SeenChoices = Set<string>;

const SINGLE_CHOICES = ['pastaId', 'sauceId'] as const;

function quantities(plate: PlateDraft): Map<string, number> {
  return new Map(Object.entries({ ...plate.toppings, ...plate.extras }));
}

/** Garniture ou extra : retenu seulement si UN seul produit change (un geste du client). */
function plateChanges(before: PlateDraft, after: PlateDraft): SelectionChange[] {
  const previous = quantities(before);
  const next = quantities(after);
  const changed = [...new Set([...previous.keys(), ...next.keys()])].filter(
    (id) => (previous.get(id) ?? 0) !== (next.get(id) ?? 0),
  );
  const [id] = changed;
  if (changed.length !== 1 || id === undefined) return [];
  const added = (next.get(id) ?? 0) > (previous.get(id) ?? 0);
  return [{ kind: added ? 'added' : 'removed', itemId: `plate:${id}` }];
}

/** Ligne de panier : retenue seulement si une seule ligne apparaît ou disparaît. */
function cartChanges(before: SessionState, after: SessionState): SelectionChange[] {
  const previous = new Set(before.cart.map((line) => line.id));
  const next = new Set(after.cart.map((line) => line.id));
  const added = [...next].filter((id) => !previous.has(id));
  const removed = [...previous].filter((id) => !next.has(id));
  if (added.length + removed.length !== 1) return [];
  const [id] = [...added, ...removed];
  return [{ kind: added.length === 1 ? 'added' : 'removed', itemId: `line:${id}` }];
}

function revisits(before: PlateDraft, after: PlateDraft, seen: SeenChoices): SelectionChange[] {
  return SINGLE_CHOICES.flatMap((choice) => {
    const [from, to] = [before[choice], after[choice]];
    if (from) seen.add(from);
    return from && to && from !== to && seen.has(to) ? [{ kind: 'revisit', itemId: to }] : [];
  });
}

/**
 * Traduit une évolution de la session en gestes du client. Les remplacements d'ensemble
 * (fin de session, commande reçue du téléphone, assiette chargée ou terminée) sont ignorés.
 */
export function selectionChanges(
  before: SessionState,
  after: SessionState,
  seen: SeenChoices,
): SelectionChange[] {
  const replaced = after === INITIAL_SESSION || before.draft?.id !== after.draft?.id;
  const plateEnded = after.plate.pastaId === null && before.plate.pastaId !== null;
  if (replaced || plateEnded) seen.clear();
  if (replaced) return [];
  const cart = cartChanges(before, after);
  if (plateEnded || before.editingLineId !== after.editingLineId) return cart;
  return [
    ...cart,
    ...plateChanges(before.plate, after.plate),
    ...revisits(before.plate, after.plate, seen),
  ];
}
