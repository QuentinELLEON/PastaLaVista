import type {
  CustomerProfileDto,
  DraftProblem,
  HelpAnswer,
  Locale,
  OrderDraftDto,
  OrderLine,
  OrderMode,
  PayDraftResponse,
} from '@pastalavista/shared';
import { addLine, addOptionToLine, replaceLine, setLineQuantity } from '../cart/cart';
import {
  EMPTY_PLATE,
  lineToPlate,
  plateToLine,
  type ComposeStep,
  type PlateDraft,
} from '../cart/plate';
import type { Catalog } from '../catalog/catalog';
import { EMPTY_DIETARY_FILTERS, type DietaryFilters } from '../../shared/dietary';
import type { ProductAffinity } from '../../shared/affinities';

export interface DraftRef {
  id: string;
  code: string;
  token: string;
  expiresAt: string;
  /** Heure de préparation, affichée à la reprise. */
  createdAt: string;
}

/**
 * État de la commande en cours. Il vit AU-DESSUS de l'IHM adaptative : changer de profil ou de
 * disposition ré-injecte le même état (panier, étape, assiette en cours, aide).
 */
export interface SessionState {
  language: Locale;
  mode: OrderMode;
  customer: CustomerProfileDto | null;
  sessionToken: string | null;
  cart: OrderLine[];
  plate: PlateDraft;
  plateStep: ComposeStep;
  editingLineId: string | null;
  draft: DraftRef | null;
  retrievedFromPhone: boolean;
  draftProblem: DraftProblem;
  order: PayDraftResponse | null;
  helpAnswer: HelpAnswer;
  helpRequested: boolean;
  nutritionChoice: boolean | null;
  dietaryFilters: DietaryFilters;
  proteinMode: boolean;
  affinity: ProductAffinity | null;
  affinityDismissed: boolean;
  highContrast: boolean;
  staffCalled: boolean;
}

export const INITIAL_SESSION: SessionState = {
  language: 'fr',
  mode: 'dine-in',
  customer: null,
  sessionToken: null,
  cart: [],
  plate: EMPTY_PLATE,
  plateStep: 'pasta',
  editingLineId: null,
  draft: null,
  retrievedFromPhone: false,
  draftProblem: 'none',
  order: null,
  helpAnswer: 'none',
  helpRequested: false,
  nutritionChoice: null,
  dietaryFilters: EMPTY_DIETARY_FILTERS,
  proteinMode: false,
  affinity: null,
  affinityDismissed: false,
  highContrast: false,
  staffCalled: false,
};

export type SessionAction =
  | { type: 'setLanguage'; language: Locale }
  | { type: 'setMode'; mode: OrderMode }
  | { type: 'login'; customer: CustomerProfileDto; sessionToken: string | null }
  | { type: 'logout' }
  | { type: 'addLine'; line: OrderLine }
  | { type: 'setLineQuantity'; lineId: string; quantity: number }
  | { type: 'addOption'; lineId: string; productId: string }
  | { type: 'replaceCart'; cart: OrderLine[] }
  | { type: 'patchPlate'; patch: Partial<PlateDraft> }
  | { type: 'setPlateStep'; step: ComposeStep }
  | { type: 'editLine'; lineId: string; catalog: Catalog }
  | { type: 'startPlateFromLine'; line: OrderLine; catalog: Catalog }
  | { type: 'finishPlate'; lineId: string }
  | { type: 'resetPlate' }
  | { type: 'setDraft'; draft: DraftRef | null }
  | {
      type: 'receiveDraft';
      draft: OrderDraftDto;
      token: string;
      customer: CustomerProfileDto | null;
      /** Ajouter au panier de la borne au lieu de le remplacer (choix du client). */
      merge?: boolean;
    }
  | { type: 'setDraftProblem'; problem: DraftProblem }
  | { type: 'setOrder'; order: PayDraftResponse }
  | { type: 'answerHelp'; answer: HelpAnswer }
  | { type: 'requestHelp'; requested: boolean }
  | { type: 'setNutritionChoice'; enabled: boolean }
  | { type: 'setDietaryFilters'; filters: DietaryFilters }
  | { type: 'setProteinMode'; enabled: boolean }
  | { type: 'setAffinity'; affinity: ProductAffinity }
  | { type: 'dismissAffinity' }
  | { type: 'setHighContrast'; enabled: boolean }
  | { type: 'callStaff'; called: boolean }
  | { type: 'reset' }
  | { type: 'hydrate'; state: SessionState };

function draftRef(draft: OrderDraftDto, token: string): DraftRef {
  const { id, code, expiresAt, createdAt } = draft;
  return { id, code, token, expiresAt, createdAt };
}

/** Panier après réception de la commande du téléphone. */
function receivedCart(state: SessionState, draft: OrderDraftDto, merge: boolean): OrderLine[] {
  if (!merge) return draft.lines;
  // La même commande déjà reçue ne doit pas être comptée deux fois
  return state.draft?.id === draft.id ? state.cart : draft.lines.reduce(addLine, state.cart);
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'setDietaryFilters':
      return { ...state, dietaryFilters: action.filters };
    case 'setProteinMode':
      return { ...state, proteinMode: action.enabled };
    case 'setAffinity':
      return state.affinityDismissed || state.affinity?.targetId === action.affinity.targetId
        ? state
        : { ...state, affinity: action.affinity };
    case 'dismissAffinity':
      return { ...state, affinity: null, affinityDismissed: true };
    case 'setLanguage':
      return { ...state, language: action.language };
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'login':
      return { ...state, customer: action.customer, sessionToken: action.sessionToken };
    case 'logout':
      return { ...state, customer: null, sessionToken: null };
    case 'addLine':
      return { ...state, cart: addLine(state.cart, action.line) };
    case 'setLineQuantity':
      return { ...state, cart: setLineQuantity(state.cart, action.lineId, action.quantity) };
    case 'addOption':
      return { ...state, cart: addOptionToLine(state.cart, action.lineId, action.productId) };
    case 'replaceCart':
      return { ...state, cart: action.cart };
    case 'patchPlate':
      return { ...state, plate: { ...state.plate, ...action.patch } };
    case 'setPlateStep':
      return { ...state, plateStep: action.step };
    case 'editLine': {
      const line = state.cart.find((candidate) => candidate.id === action.lineId);
      if (!line) return state;
      return {
        ...state,
        plate: lineToPlate(line, action.catalog),
        plateStep: 'pasta',
        editingLineId: line.id,
      };
    }
    case 'startPlateFromLine':
      return {
        ...state,
        plate: lineToPlate(action.line, action.catalog),
        plateStep: 'pasta',
        editingLineId: null,
      };
    case 'finishPlate': {
      const line = plateToLine(state.plate, action.lineId);
      if (!line) return state;
      const cart = state.editingLineId
        ? replaceLine(state.cart, state.editingLineId, { ...line, id: state.editingLineId })
        : addLine(state.cart, line);
      return { ...state, cart, plate: EMPTY_PLATE, plateStep: 'pasta', editingLineId: null };
    }
    case 'resetPlate':
      return { ...state, plate: EMPTY_PLATE, plateStep: 'pasta', editingLineId: null };
    case 'setDraft':
      return { ...state, draft: action.draft };
    case 'receiveDraft':
      // La commande du téléphone remplace le panier de la borne, ou s'y ajoute si le client l'a choisi ;
      // le tout sera payé en une fois sous le code du téléphone
      return {
        ...state,
        cart: receivedCart(state, action.draft, action.merge ?? false),
        mode: action.draft.mode,
        language: action.draft.locale,
        customer: action.customer ?? state.customer,
        draft: draftRef(action.draft, action.token),
        retrievedFromPhone: true,
        draftProblem: 'none',
      };
    case 'setDraftProblem':
      return { ...state, draftProblem: action.problem };
    case 'setOrder':
      return { ...state, order: action.order };
    case 'answerHelp':
      return { ...state, helpAnswer: action.answer, helpRequested: false };
    case 'requestHelp':
      return { ...state, helpRequested: action.requested };
    case 'setNutritionChoice':
      return {
        ...state,
        nutritionChoice: action.enabled,
        proteinMode: state.proteinMode && action.enabled,
      };
    case 'setHighContrast':
      return { ...state, highContrast: action.enabled };
    case 'callStaff':
      return { ...state, staffCalled: action.called };
    case 'reset':
      // Fin de session : on ne garde rien (écran public), pas même le contraste ni la langue
      return INITIAL_SESSION;
    case 'hydrate':
      return action.state;
  }
}
