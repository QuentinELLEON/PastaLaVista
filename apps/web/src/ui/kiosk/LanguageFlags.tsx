import { LOCALES } from '@pastalavista/shared';
import { useSession } from '../../state/SessionProvider';
import { LanguageFlag } from './LanguageFlag';

/** Nom de chaque langue écrit dans cette langue : le client le reconnaît sans lire le français. */
const LANGUAGE_NAMES = { fr: 'Français', en: 'English', ru: 'Русский' } as const;

/**
 * Drapeaux du premier écran : un appui change la langue tout de suite, sans écran dédié ni
 * bouton « Continuer ». Le drapeau n'est qu'un repère, le nom de la langue porte l'information.
 */
export function LanguageFlags() {
  const { state, dispatch, t } = useSession();
  return (
    <div className="k-flags" role="group" aria-label={t('language.group')}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          className="k-flags__choice"
          lang={locale}
          aria-pressed={state.language === locale}
          onClick={() => dispatch({ type: 'setLanguage', language: locale })}
        >
          <LanguageFlag code={locale} />
          <span>{LANGUAGE_NAMES[locale]}</span>
        </button>
      ))}
    </div>
  );
}
