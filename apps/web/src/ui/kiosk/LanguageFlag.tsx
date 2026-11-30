/** Drapeaux dessinés en SVG (repère visuel seulement : le nom de la langue porte l'information). */
export type FlagCode = 'fr' | 'en' | 'ru' | 'es' | 'de' | 'it' | 'zh' | 'pt';

const FLAGS: Record<FlagCode, string> = {
  fr: '<path fill="#fff" d="M0 0h90v60H0z"/><path fill="#002395" d="M0 0h30v60H0z"/><path fill="#ED2939" d="M60 0h30v60H60z"/>',
  en: '<path fill="#012169" d="M0 0h90v60H0z"/><path stroke="#fff" stroke-width="12" d="m0 0 90 60m0-60L0 60"/><path stroke="#C8102E" stroke-width="4" d="m0 0 90 60m0-60L0 60"/><path stroke="#fff" stroke-width="20" d="M45 0v60M0 30h90"/><path stroke="#C8102E" stroke-width="12" d="M45 0v60M0 30h90"/>',
  ru: '<path fill="#fff" d="M0 0h90v60H0z"/><path fill="#0039A6" d="M0 20h90v20H0z"/><path fill="#D52B1E" d="M0 40h90v20H0z"/>',
  es: '<path fill="#AA151B" d="M0 0h90v60H0z"/><path fill="#F1BF00" d="M0 15h90v30H0z"/><path fill="#AA151B" d="M23 25h12v10a6 6 0 0 1-12 0z"/><path fill="#fff" d="M25 28h3v5h-3zm5 0h3v5h-3z"/>',
  de: '<path fill="#000" d="M0 0h90v20H0z"/><path fill="#DD0000" d="M0 20h90v20H0z"/><path fill="#FFCE00" d="M0 40h90v20H0z"/>',
  it: '<path fill="#fff" d="M0 0h90v60H0z"/><path fill="#009246" d="M0 0h30v60H0z"/><path fill="#CE2B37" d="M60 0h30v60H60z"/>',
  zh: '<path fill="#DE2910" d="M0 0h90v60H0z"/><path fill="#FFDE00" d="m15 6 2 6h7l-6 4 2 7-5-4-6 4 2-7-5-4h7zm15-3 1 2h3l-2 2 1 2-3-1-2 1 1-2-2-2h2zm6 8 1 2h3l-2 2 1 2-3-1-2 1 1-2-2-2h2zm0 8 1 2h3l-2 2 1 2-3-1-2 1 1-2-2-2h2zm-6 6 1 2h3l-2 2 1 2-3-1-2 1 1-2-2-2h2z"/>',
  pt: '<path fill="#DA291C" d="M0 0h90v60H0z"/><path fill="#046A38" d="M0 0h36v60H0z"/><circle cx="36" cy="30" r="13" fill="none" stroke="#FFCD00" stroke-width="3"/><path fill="#DA291C" stroke="#fff" stroke-width="2" d="M29 23h14v10a7 7 0 0 1-14 0z"/>',
};

export function LanguageFlag({ code }: { code: FlagCode }) {
  return (
    <svg
      className="k-language__flag"
      viewBox="0 0 90 60"
      preserveAspectRatio="none"
      aria-hidden="true"
      // Chaînes constantes définies ci-dessus, aucune donnée externe
      dangerouslySetInnerHTML={{ __html: FLAGS[code] }}
    />
  );
}
