import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LOCALES, type Locale } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { CHOOSE_LANGUAGE, LANGUAGE_UNAVAILABLE } from '../../../adaptation/rules/targetedHelp.data';
import { translate } from '../../../i18n';
import { SimulateTicketScan } from '../../../dev/Simulators';
import { QUERY_PARAMS } from '../../../shared/constants';
import { useSession } from '../../../state/SessionProvider';
import { Button } from '../../shared/Button';
import { KioskLayout } from '../KioskLayout';
import { KioskLoginPanel } from '../KioskLoginPanel';
import { useKioskLogin } from '../kioskHooks';
import { KIOSK_PATHS } from '../kioskPaths';
import { LanguageFlag, type FlagCode } from '../LanguageFlag';
import { readReturnState } from '../navigationState';

/** Langues affichées ; seules celles qui ont un dictionnaire (LOCALES) sont sélectionnables. */
const DISPLAYED_LANGUAGES: ReadonlyArray<{ code: FlagCode; name: string }> = [
  { code: 'fr', name: 'Français' },
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'es', name: 'Español' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'zh', name: '中文' },
  { code: 'pt', name: 'Português' },
];
const SUBTITLE_LOCALES: readonly Locale[] = ['en', 'ru'];

const isTranslated = (code: FlagCode): code is Locale =>
  (LOCALES as readonly string[]).includes(code);

/**
 * Choix de la langue : premier écran de chaque commande, et écran de changement en cours de commande
 * (le bouton « Retour » n'existe que dans ce second cas ; le panier est conservé).
 */
export function LanguageScreen() {
  useStepBoundary('language');
  const { state, dispatch, t } = useSession();
  const config = useUiConfig();
  const navigate = useNavigate();
  const location = useLocation();
  const origin = readReturnState(location.state);
  const [initialLanguage] = useState(state.language);
  const [selected, setSelected] = useState<Locale | null>(origin ? initialLanguage : null);
  const labelLocale = selected ?? initialLanguage;
  const [scanMissing, setScanMissing] = useState(false);
  const token = new URLSearchParams(location.search).get(QUERY_PARAMS.token);
  const login = useKioskLogin(!origin && !token && !state.customer);

  useEffect(() => {
    if (!origin && login.status === 'authenticated') navigate(KIOSK_PATHS.home, { replace: true });
  }, [login.status, navigate, origin]);

  if (!origin && token) return <Navigate to={KIOSK_PATHS.retrieve + location.search} replace />;

  function scan(orderToken: string) {
    const search = new URLSearchParams({ [QUERY_PARAMS.token]: orderToken });
    navigate(`${KIOSK_PATHS.retrieve}?${search}`, { replace: true });
  }

  function select(locale: Locale) {
    setSelected(locale);
    dispatch({ type: 'setLanguage', language: locale });
  }

  function returnToOrigin() {
    if (origin) navigate(origin.from, { state: origin.fromState });
  }

  function confirm() {
    if (!selected) return;
    if (origin && selected === initialLanguage) returnToOrigin();
    // Après le choix d'une langue non française, la borne présente le concept (règle RU3)
    else navigate(config.content.conceptIntro ? KIOSK_PATHS.concept : KIOSK_PATHS.home);
  }

  const dock = (
    <section className="k-dock k-dock--checkout">
      {origin ? (
        <Button
          signal="back"
          lang={labelLocale}
          style={{ width: 260 }}
          onClick={() => {
            dispatch({ type: 'setLanguage', language: initialLanguage });
            returnToOrigin();
          }}
        >
          {translate(labelLocale, 'common.back')}
        </Button>
      ) : null}
      <Button
        variant="primary"
        grow
        lang={labelLocale}
        disabled={!selected}
        data-sense-condition={selected ? undefined : CHOOSE_LANGUAGE}
        onClick={confirm}
      >
        {translate(labelLocale, 'language.continue')}
      </Button>
    </section>
  );

  return (
    <KioskLayout
      step="choose"
      variant="wide"
      dock={dock}
      languageEntry={{ selected }}
      automaticHelpEnabled={false}
    >
      <div>
        {/* Le client ne lit pas encore forcément le français : le titre est répété dans d'autres langues */}
        <h1 id="language-title" className="k-title k-language__title" lang="fr">
          {translate('fr', 'language.title')}
        </h1>
        <p className="k-language__subtitle">
          {SUBTITLE_LOCALES.map((locale, index) => (
            <span key={locale} lang={locale}>
              {index > 0 ? ' · ' : ''}
              {translate(locale, 'language.title')}
            </span>
          ))}
        </p>
      </div>
      <div
        className="k-grid k-language"
        role="group"
        aria-labelledby="language-title"
        aria-describedby="language-available"
      >
        {DISPLAYED_LANGUAGES.map(({ code, name }) => (
          <button
            key={code}
            type="button"
            className="k-language__choice"
            lang={code}
            disabled={!isTranslated(code)}
            data-sense-condition={isTranslated(code) ? undefined : LANGUAGE_UNAVAILABLE}
            aria-pressed={isTranslated(code) ? selected === code : undefined}
            onClick={isTranslated(code) ? () => select(code) : undefined}
          >
            <LanguageFlag code={code} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <p id="language-available" className="k-subtitle" lang={labelLocale}>
        {translate(labelLocale, 'language.available')}
      </p>
      {!origin && !state.customer ? (
        <section className="k-stack">
          <KioskLoginPanel login={login} />
          <SimulateTicketScan onScan={scan} onNothingToScan={() => setScanMissing(true)} />
          {scanMissing ? (
            <p className="k-status" role="alert">
              {t('retrieve.simulateNone')}
            </p>
          ) : null}
          <Button onClick={() => navigate(KIOSK_PATHS.retrieve)}>{t('home.retrieve')}</Button>
        </section>
      ) : null}
    </KioskLayout>
  );
}

/** Découvrir le concept : trois étapes et rappel que kcal et protéines sont affichés. */
export function ConceptScreen() {
  useStepBoundary('concept');
  const { t } = useSession();
  const navigate = useNavigate();
  const steps = ['concept.step1', 'concept.step2', 'concept.step3'] as const;
  return (
    <KioskLayout variant="wide">
      <h1 className="k-title" style={{ fontSize: 44 }}>
        {t('concept.title')}
      </h1>
      <p className="k-subtitle" style={{ fontSize: 28 }}>
        {t('concept.intro')}
      </p>
      <ol className="k-concept" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {steps.map((key, index) => (
          <li key={key} className="card k-concept__step">
            <i aria-hidden="true">{index + 1}</i>
            {t(key)}
          </li>
        ))}
      </ol>
      <p style={{ fontSize: 26, fontWeight: 800, color: 'var(--green)' }}>
        {t('concept.nutrition')}
      </p>
      <div style={{ marginTop: 'auto', display: 'flex', gap: 16 }}>
        <Button
          grow
          signal="back"
          onClick={() => navigate(KIOSK_PATHS.language, { state: { from: KIOSK_PATHS.concept } })}
        >
          {t('common.back')}
        </Button>
        <Button variant="primary" grow onClick={() => navigate(KIOSK_PATHS.menu)}>
          {t('concept.start')}
        </Button>
      </div>
    </KioskLayout>
  );
}
