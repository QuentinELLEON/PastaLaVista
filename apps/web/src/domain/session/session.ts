import type {
  CustomerProfileDto,
  DisplayRequest,
  DisplaySettingName,
  DraftProblem,
  HelpAnswer,
  KioskLoginProof,
  Locale,
  OrderDraftDto,
  OrderLine,
  OrderMode,
  PayDraftResponse,
} from '@pastalavista/shared';
import {
  addLine,
  addOptionToLine,
  isLineAvailable,
  isSameLine,
  replaceLine,
  setLineQuantity,
} from '../cart/cart';
import {
  EMPTY_PLATE,
  lineToPlate,
  plateToLine,
  type ComposeStep,
  type PlateDraft,
} from '../cart/plate';
import type { Catalog } from '../catalog/catalog';
import {
  INITIAL_DISPLAY,
  applyRequest,
  cancelRequests,
  chooseLanguage,
  forgetRequests,
  refuseRequests,
  requestedSettings,
  withDisplay,
  type DisplayState,
} from './displaySettings';
import { EMPTY_DIETARY_FILTERS, type DietaryFilters } from '../../shared/dietary';
import type { ProductAffinity } from '../../shared/affinities';
import { INITIAL_OFFER_STATE, type OfferState } from '../../shared/offer';

export interface DraftRef {
  id: string;
  code: string;
  token: string;
  kioskLoginId?: string;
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
  kioskLogin: KioskLoginProof | null;
  cart: OrderLine[];
  plate: PlateDraft;
  plateStep: ComposeStep;
  editingLineId: string | null;
  resumingPhonePlate: boolean;
  draft: DraftRef | null;
  retrievedFromPhone: boolean;
  unavailableProductIds: string[];
  draftProblem: DraftProblem;
  order: PayDraftResponse | null;
  helpAnswer: HelpAnswer;
  paceAnswer: HelpAnswer;
  expressSuggestionUsed: boolean;
  duoOffer: OfferState;
  helpRequested: boolean;
  /** Réglages d'écran demandés (contraste, kcal, densité...) : un seul modèle, annulable. */
  display: DisplayState;
  dietaryFilters: DietaryFilters;
  proteinMode: boolean;
  /** Le client a masqué les commandes kcal/protéines proposées d'après son profil. */
  nutritionControlsDismissed: boolean;
  /** Le client a touché aux filtres alimentaires : ils restent en tête jusqu'à la fin de la session. */
  dietaryFiltersUsed: boolean;
  affinity: ProductAffinity | null;
  affinityDismissed: boolean;
  /** Types de suggestion refusés (« Non merci ») : ils ne reviennent pas dans la session. */
  declinedSuggestions: string[];
  /** Plat qui vient d'être ajouté : les compléments sont proposés juste en dessous (L34). */
  afterAddLineId: string | null;
  staffCalled: boolean;
}

const clearedPlate = {
  plate: EMPTY_PLATE,
  plateStep: 'pasta' as const,
  editingLineId: null,
  resumingPhonePlate: false,
};

export const INITIAL_SESSION: SessionState = {
  language: 'fr',
  mode: 'dine-in',
  customer: null,
  sessionToken: null,
  kioskLogin: null,
  cart: [],
  ...clearedPlate,
  draft: null,
  retrievedFromPhone: false,
  unavailableProductIds: [],
  draftProblem: 'none',
  order: null,
  helpAnswer: 'none',
  paceAnswer: 'none',
  expressSuggestionUsed: false,
  duoOffer: INITIAL_OFFER_STATE,
  helpRequested: false,
  display: INITIAL_DISPLAY,
  dietaryFilters: EMPTY_DIETARY_FILTERS,
  proteinMode: false,
  nutritionControlsDismissed: false,
  dietaryFiltersUsed: false,
  affinity: null,
  affinityDismissed: false,
  declinedSuggestions: [],
  afterAddLineId: null,
  staffCalled: false,
};

export type SessionAction =
  | { type: 'setLanguage'; language: Locale }
  | { type: 'setMode'; mode: OrderMode }
  | {
      type: 'login';
      customer: CustomerProfileDto;
      sessionToken: string | null;
      kioskLogin?: KioskLoginProof;
    }
  | { type: 'logout' }
  | { type: 'addLine'; line: OrderLine }
  | { type: 'setLineQuantity'; lineId: string; quantity: number }
  | { type: 'addOption'; lineId: string; productId: string }
  | { type: 'replaceCart'; cart: OrderLine[] }
  | { type: 'patchPlate'; patch: Partial<PlateDraft> }
  | { type: 'setPlateStep'; step: ComposeStep }
  | { type: 'editLine'; lineId: string; catalog: Catalog }
  | { type: 'startPlateFromLine'; line: OrderLine; catalog: Catalog }
  | { type: 'finishPlate'; lineId: string; catalog: Catalog }
  | { type: 'resetPlate' }
  | { type: 'setDraft'; draft: DraftRef | null }
  | {
      type: 'receiveDraft';
      draft: OrderDraftDto;
      token: string;
      kioskLoginId?: string;
      customer: CustomerProfileDto | null;
      /** Ajouter au panier de la borne au lieu de le remplacer (choix du client). */
      merge?: boolean;
    }
  | { type: 'setDraftProblem'; problem: DraftProblem }
  | { type: 'markUnavailableProduct'; productId: string }
  | { type: 'setOrder'; order: PayDraftResponse }
  | { type: 'answerHelp'; answer: HelpAnswer }
  | { type: 'answerPace'; answer: 'accepted' | 'declined' }
  | { type: 'consumeExpressSuggestion' }
  | { type: 'seeDuoOffer'; visit: string }
  | { type: 'answerDuoOffer'; answer: 'accepted' | 'declined' }
  | { type: 'requestHelp'; requested: boolean }
  | { type: 'setNutritionChoice'; enabled: boolean }
  | { type: 'setDietaryFilters'; filters: DietaryFilters }
  | { type: 'setProteinMode'; enabled: boolean }
  | { type: 'setAffinity'; affinity: ProductAffinity }
  | { type: 'dismissAffinity' }
  | { type: 'declineSuggestion'; kind: string }
  | { type: 'showAfterAdd'; lineId: string; productId: string }
  | { type: 'closeAfterAdd' }
  | { type: 'setHighContrast'; enabled: boolean }
  | { type: 'applyDisplaySettings'; request: DisplayRequest }
  | { type: 'cancelDisplaySettings'; settings: readonly DisplaySettingName[] }
  | { type: 'refuseDisplaySettings'; settings: readonly DisplaySettingName[] }
  | { type: 'callStaff'; called: boolean }
  | { type: 'dismissNutritionControls' }
  | { type: 'reset' }
  | { type: 'hydrate'; state: SessionState };

function draftRef(draft: OrderDraftDto, token: string): DraftRef {
  const { id, code, expiresAt, createdAt } = draft;
  return { id, code, token, expiresAt, createdAt };
}

/** Raccourci des interrupteurs de l'écran : un réglage choisi par le client. */
function choose(state: SessionState, settings: DisplayRequest['settings']): SessionState {
  return withDisplay(state, applyRequest(state.display, { settings, origin: 'explicit' }));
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
      return { ...state, dietaryFilters: action.filters, dietaryFiltersUsed: true };
    case 'setProteinMode': {
      // Activer le mode protéines est plus récent qu'un « sans kcal » : les grammes reviennent
      const hidden = requestedSettings(state.display).showNutrition === false;
      return {
        ...state,
        display:
          action.enabled && hidden
            ? forgetRequests(state.display, ['showNutrition'])
            : state.display,
        proteinMode: action.enabled,
        nutritionControlsDismissed: false,
      };
    }
    case 'dismissNutritionControls':
      // Masquer, c'est revenir à l'affichage standard : ni kcal choisies, ni mode protéines
      return {
        ...state,
        nutritionControlsDismissed: true,
        display: forgetRequests(state.display, ['showNutrition']),
        proteinMode: false,
      };
    case 'setAffinity':
      return state.affinityDismissed || state.affinity?.targetId === action.affinity.targetId
        ? state
        : { ...state, affinity: action.affinity };
    case 'dismissAffinity':
      return { ...state, affinity: null, affinityDismissed: true };
    case 'declineSuggestion':
      return {
        ...state,
        afterAddLineId: null,
        declinedSuggestions: state.declinedSuggestions.includes(action.kind)
          ? state.declinedSuggestions
          : [...state.declinedSuggestions, action.kind],
      };
    case 'showAfterAdd': {
      // Un plat identique à une ligne existante s'y ajoute : c'est elle qu'on complète
      const line =
        state.cart.find(({ id }) => id === action.lineId) ??
        state.cart.findLast(({ productId }) => productId === action.productId);
      return { ...state, afterAddLineId: line?.id ?? null };
    }
    case 'closeAfterAdd':
      return state.afterAddLineId === null ? state : { ...state, afterAddLineId: null };
    case 'setLanguage':
      return chooseLanguage(state, action.language);
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'login':
      return {
        ...state,
        customer: action.customer,
        sessionToken: action.sessionToken,
        kioskLogin: action.kioskLogin ?? null,
      };
    case 'logout':
      return { ...state, customer: null, sessionToken: null, kioskLogin: null };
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
      const original = state.cart.find(({ id }) => id === state.editingLineId);
      if (state.editingLineId && !original) return state;
      let cart = state.cart;
      if (original) {
        const originalPlate = plateToLine(lineToPlate(original, action.catalog), original.id);
        if (
          !isLineAvailable(original, action.catalog) ||
          !originalPlate ||
          !isSameLine(originalPlate, line)
        ) {
          cart = replaceLine(cart, original.id, {
            ...line,
            id: original.id,
            quantity: original.quantity,
          });
        }
      } else {
        cart = addLine(cart, line);
      }
      return { ...state, cart, ...clearedPlate };
    }
    case 'resetPlate':
      return { ...state, ...clearedPlate };
    case 'setDraft':
      return { ...state, draft: action.draft };
    case 'receiveDraft': {
      const { plateInProgress } = action.draft;
      const keepLocalPlate = action.merge && state.draft?.id === action.draft.id;
      // La commande du téléphone remplace le panier de la borne, ou s'y ajoute si le client l'a choisi ;
      // le tout sera payé en une fois sous le code du téléphone
      return {
        ...chooseLanguage(state, action.draft.locale),
        ...(!keepLocalPlate && {
          ...clearedPlate,
          plate: plateInProgress?.plate ?? EMPTY_PLATE,
          plateStep: plateInProgress?.step ?? 'pasta',
          resumingPhonePlate: !!plateInProgress,
        }),
        cart: receivedCart(state, action.draft, action.merge ?? false),
        mode: action.draft.mode,
        customer: action.customer ?? state.customer,
        draft: {
          ...draftRef(action.draft, action.token),
          ...(action.kioskLoginId ? { kioskLoginId: action.kioskLoginId } : {}),
        },
        retrievedFromPhone: true,
        unavailableProductIds: [
          ...new Set([
            ...state.unavailableProductIds,
            ...(action.draft.unavailableProductIds ?? []),
          ]),
        ],
        draftProblem: 'none',
      };
    }
    case 'setDraftProblem':
      return { ...state, draftProblem: action.problem };
    case 'markUnavailableProduct':
      return {
        ...state,
        unavailableProductIds: [...new Set([...state.unavailableProductIds, action.productId])],
      };
    case 'setOrder':
      return { ...state, order: action.order };
    case 'answerPace':
      return { ...state, paceAnswer: action.answer };
    case 'consumeExpressSuggestion':
      return { ...state, expressSuggestionUsed: true };
    case 'seeDuoOffer':
      // Seule la première présentation compte : elle permet de ne pas relancer le client
      return state.duoOffer.seenVisit === null
        ? { ...state, duoOffer: { ...state.duoOffer, seenVisit: action.visit } }
        : state;
    case 'answerDuoOffer':
      return { ...state, duoOffer: { ...state.duoOffer, answer: action.answer } };
    case 'answerHelp':
      return { ...state, helpAnswer: action.answer, helpRequested: false };
    case 'requestHelp':
      return { ...state, helpRequested: action.requested };
    case 'setNutritionChoice':
      return {
        ...choose(state, { showNutrition: action.enabled }),
        proteinMode: state.proteinMode && action.enabled,
        nutritionControlsDismissed: false,
      };
    case 'setHighContrast':
      return choose(state, { highContrast: action.enabled });
    case 'applyDisplaySettings':
      return withDisplay(state, applyRequest(state.display, action.request));
    case 'cancelDisplaySettings':
      return withDisplay(state, cancelRequests(state.display, action.settings));
    case 'refuseDisplaySettings':
      return withDisplay(state, refuseRequests(state.display, action.settings));
    case 'callStaff':
      return { ...state, staffCalled: action.called };
    case 'reset':
      // Fin de session : on ne garde rien (écran public), pas même le contraste ni la langue
      return INITIAL_SESSION;
    case 'hydrate':
      return action.state;
  }
}
