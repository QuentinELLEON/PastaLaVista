import type {
  DisplayRequest,
  DisplaySettingName,
  DisplaySettings,
  Locale,
  SettingOrigin,
} from '@pastalavista/shared';

type SettingValue = NonNullable<DisplaySettings[DisplaySettingName]>;

/** Un réglage demandé, avec ce qu'il a remplacé pour pouvoir y revenir. */
export interface RequestedSetting {
  value: SettingValue;
  origin: SettingOrigin;
  /** `null` : avant cette demande, l'écran suivait les règles seules. */
  before: RequestedSetting | null;
}

export interface DisplayState {
  requested: Partial<Record<DisplaySettingName, RequestedSetting>>;
  /** Réglages refusés : ils ne sont plus proposés (devinés) de la session. */
  refused: readonly DisplaySettingName[];
  /** Langue à retrouver quand la demande de langue est annulée. */
  languageBefore: Locale | null;
}

export const INITIAL_DISPLAY: DisplayState = { requested: {}, refused: [], languageBefore: null };

/** Un choix explicite l'emporte sur une déduction, même acceptée. */
const ORIGIN_RANK: Record<SettingOrigin, number> = { accepted: 1, explicit: 2 };

/** Valeurs en vigueur, sans leur historique : ce que lit l'adaptation. */
export function requestedSettings({ requested }: DisplayState): DisplaySettings {
  return Object.fromEntries(
    Object.entries(requested).map(([name, setting]) => [name, setting.value]),
  ) as DisplaySettings;
}

function replace(
  display: DisplayState,
  names: readonly DisplaySettingName[],
  next: (current: RequestedSetting) => RequestedSetting | null,
): DisplayState {
  const requested = { ...display.requested };
  for (const name of names) {
    const current = requested[name];
    if (!current) continue;
    const setting = next(current);
    if (setting) requested[name] = setting;
    else delete requested[name];
  }
  return { ...display, requested };
}

export function applyRequest(
  display: DisplayState,
  { settings, origin }: DisplayRequest,
): DisplayState {
  const requested = { ...display.requested };
  for (const [key, value] of Object.entries(settings)) {
    const name = key as DisplaySettingName;
    const current = requested[name] ?? null;
    if (value === undefined) continue;
    if (origin === 'accepted' && display.refused.includes(name)) continue;
    if (current && ORIGIN_RANK[current.origin] > ORIGIN_RANK[origin]) continue;
    if (current?.value === value) requested[name] = { ...current, origin };
    else requested[name] = { value, origin, before: current };
  }
  return { ...display, requested };
}

/** Revient à l'état précédent de chaque réglage. */
export function cancelRequests(
  display: DisplayState,
  names: readonly DisplaySettingName[],
): DisplayState {
  return replace(display, names, (current) => current.before);
}

/** Oublie les demandes, historique compris : le client vient de faire un autre choix. */
export function forgetRequests(
  display: DisplayState,
  names: readonly DisplaySettingName[],
): DisplayState {
  return replace(display, names, () => null);
}

/** Retire ce qui avait été deviné et ne le propose plus ; les choix explicites restent. */
export function refuseRequests(
  display: DisplayState,
  names: readonly DisplaySettingName[],
): DisplayState {
  const lastExplicit = (setting: RequestedSetting | null): RequestedSetting | null =>
    setting?.origin === 'accepted' ? lastExplicit(setting.before) : setting;
  return {
    ...replace(display, names, lastExplicit),
    refused: [...new Set([...display.refused, ...names])],
  };
}

interface LanguageHolder {
  language: Locale;
  display: DisplayState;
}

/**
 * La langue est lue dans toute l'application : une demande de langue est donc reportée sur
 * `language`, et son annulation retrouve la langue d'avant.
 */
export function withDisplay<S extends LanguageHolder>(state: S, display: DisplayState): S {
  const wanted = display.requested.language?.value as Locale | undefined;
  const before = state.display.languageBefore;
  return {
    ...state,
    language: wanted ?? before ?? state.language,
    display: { ...display, languageBefore: wanted ? (before ?? state.language) : null },
  };
}

/** Langue choisie à l'écran (drapeaux, globe, commande reprise) : elle remplace toute demande. */
export function chooseLanguage<S extends LanguageHolder>(state: S, language: Locale): S {
  const display = { ...forgetRequests(state.display, ['language']), languageBefore: null };
  return { ...state, language, display };
}
