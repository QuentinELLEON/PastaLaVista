import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LOCALES, type Locale } from '@pastalavista/shared';
import { useStepBoundary } from '../../../adaptation/provider/AdaptationProvider';
import { LANGUAGE_UNAVAILABLE } from '../../../adaptation/rules/targetedHelp.data';
import { translate } from '../../../i18n';
import { useSession } from '../../../state/SessionProvider';
import { Button } from '../../shared/Button';
import { KioskLayout } from '../KioskLayout';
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
 * Changement de langue en cours de commande, depuis la barre du haut : le panier est conservé et
 * « Retour » annule le choix. Une commande commence sur l'accueil, où les langues sont en drapeaux.
 */
export function LanguageScreen() {
  useStepBoundary('language');
  const { state, dispatch } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const origin = readReturnState(location.state);
  const [initialLanguage] = useState(state.language);
  const selected = state.language;

  if (!origin) return <Navigate to={KIOSK_PATHS.start} replace />;
  const { from, fromState } = origin;

  const dock = (
    <section className="k-dock k-dock--checkout">
      <Button
        signal="back"
        lang={selected}
        style={{ width: 260 }}
        onClick={() => {
          dispatch({ type: 'setLanguage', language: initialLanguage });
          navigate(from, { state: fromState });
        }}
      >
        {translate(selected, 'common.back')}
      </Button>
      <Button
        variant="primary"
        grow
        lang={selected}
        onClick={() => navigate(from, { state: fromState })}
      >
        {translate(selected, 'language.continue')}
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
        {/* Le client ne lit pas forcément la langue en cours : le titre est répété dans d'autres langues */}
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
            onClick={
              isTranslated(code)
                ? () => dispatch({ type: 'setLanguage', language: code })
                : undefined
            }
          >
            <LanguageFlag code={code} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <p id="language-available" className="k-subtitle" lang={selected}>
        {translate(selected, 'language.available')}
      </p>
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
      <h1 className="k-title" style={{ fontSize: 'var(--title-44)' }}>
        {t('concept.title')}
      </h1>
      <p className="k-subtitle" style={{ fontSize: 'var(--text-28)' }}>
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
      <p style={{ fontSize: 'var(--text-26)', fontWeight: 800, color: 'var(--green)' }}>
        {t('concept.nutrition')}
      </p>
      <div style={{ marginTop: 'auto', display: 'flex', gap: 16 }}>
        <Button grow signal="back" onClick={() => navigate(KIOSK_PATHS.start)}>
          {t('common.back')}
        </Button>
        <Button variant="primary" grow onClick={() => navigate(KIOSK_PATHS.menu)}>
          {t('concept.start')}
        </Button>
      </div>
    </KioskLayout>
  );
}
