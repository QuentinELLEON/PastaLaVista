import type { DisplaySettings, Locale } from '@pastalavista/shared';

/**
 * Demandes d'affichage reconnues par l'assistant, en données : une demande explicite est appliquée,
 * un besoin deviné est seulement proposé. La première ligne qui reconnaît un passage le consomme :
 * les tournures les plus précises viennent donc en premier. Textes russes à faire relire.
 */
export interface SettingPhrases {
  settings: DisplaySettings;
  origin: 'explicit' | 'inferred';
  phrases: Record<Locale, readonly string[]>;
}

const explicit = (
  settings: DisplaySettings,
  fr: readonly string[],
  en: readonly string[],
  ru: readonly string[],
): SettingPhrases => ({ settings, origin: 'explicit', phrases: { fr, en, ru } });

const inferred = (
  settings: DisplaySettings,
  fr: readonly string[],
  en: readonly string[],
  ru: readonly string[],
): SettingPhrases => ({ settings, origin: 'inferred', phrases: { fr, en, ru } });

export const SETTING_PHRASES: readonly SettingPhrases[] = [
  // Langue : avant « je ne comprends pas », qui désigne le parcours
  inferred(
    { language: 'en' },
    ['je ne comprends pas le français', 'je ne parle pas français'],
    ["i don't understand french", "i don't speak french"],
    ['не понимаю по-французски', 'не говорю по-французски'],
  ),
  inferred(
    { language: 'ru' },
    ['je ne parle que russe', 'je suis russe'],
    ['i only speak russian', 'i am russian'],
    ['я не понимаю этот язык', 'говорю только по-русски'],
  ),
  inferred(
    { language: 'fr' },
    ["je ne comprends pas l'anglais", 'je ne parle pas anglais'],
    ["i don't understand english", "i don't speak english"],
    ['не понимаю по-английски', 'не говорю по-английски'],
  ),
  explicit(
    { language: 'fr' },
    ['en français', 'parlez français'],
    ['in french', 'speak french'],
    ['на французском', 'по-французски'],
  ),
  explicit(
    { language: 'en' },
    ['en anglais', 'parlez anglais'],
    ['in english', 'speak english'],
    ['на английском', 'по-английски'],
  ),
  explicit(
    { language: 'ru' },
    ['en russe', 'parlez russe'],
    ['in russian', 'speak russian'],
    ['на русском', 'по-русски'],
  ),

  // Contraste : le retrait avant l'ajout, « sans contraste élevé » contenant « contraste élevé »
  explicit(
    { highContrast: false },
    ['moins de contraste', 'enlevez le contraste', 'sans contraste', 'contraste normal'],
    ['less contrast', 'normal contrast', 'turn off high contrast', 'remove the contrast'],
    ['меньше контраст', 'обычный контраст', 'отключите контраст', 'уберите контраст'],
  ),
  explicit(
    { highContrast: true },
    ['plus de contraste', 'contraste élevé', 'fort contraste', 'augmentez le contraste'],
    ['more contrast', 'high contrast', 'increase the contrast'],
    ['больше контраст', 'высокий контраст', 'увеличьте контраст', 'контрастнее'],
  ),

  // Taille du texte
  explicit(
    { textScale: 'standard' },
    ['texte normal', 'texte plus petit', 'écriture normale', 'taille normale'],
    ['normal text', 'smaller text', 'normal size'],
    ['обычный шрифт', 'обычный текст', 'шрифт поменьше'],
  ),
  explicit(
    { textScale: 'large' },
    [
      'texte plus grand',
      'plus grand texte',
      'agrandissez le texte',
      'agrandir le texte',
      'écrivez plus gros',
      'texte en grand',
    ],
    ['bigger text', 'larger text', 'increase the text size', 'bigger font', 'larger font'],
    ['крупный шрифт', 'крупнее', 'увеличьте шрифт', 'увеличьте текст'],
  ),

  // Thème
  explicit(
    { theme: 'light' },
    ['thème clair', 'mode clair', 'fond clair'],
    ['light theme', 'light mode', 'light background'],
    ['светлую тему', 'светлая тема', 'светлый фон'],
  ),
  explicit(
    { theme: 'dark' },
    ['thème sombre', 'mode sombre', 'fond sombre', 'fond noir'],
    ['dark theme', 'dark mode', 'dark background'],
    ['темную тему', 'темная тема', 'темный фон', 'ночной режим'],
  ),

  // Kcal et protéines
  explicit(
    { showNutrition: false },
    ['masquez les calories', 'cachez les calories', 'sans les calories'],
    ['hide the calories', 'hide calories'],
    ['скройте калории', 'уберите калории'],
  ),
  explicit(
    { showNutrition: true },
    [
      'affichez les calories et les protéines',
      'affiche les calories et les protéines',
      'affichez les calories',
      'affiche les calories',
      'montrez les calories',
      'voir les calories',
    ],
    ['show the calories and protein', 'show the calories', 'show calories'],
    ['покажите калории и белок', 'покажите калории', 'показать калории'],
  ),

  // Descriptions
  explicit(
    { showDescriptions: false },
    ['sans les descriptions', 'masquez les descriptions', 'cachez les descriptions'],
    ['hide the descriptions', 'hide descriptions', 'without descriptions'],
    ['без описаний', 'скройте описания', 'уберите описания'],
  ),
  explicit(
    { showDescriptions: true },
    ['affichez les descriptions', 'montrez les descriptions', 'avec les descriptions'],
    ['show the descriptions', 'show descriptions', 'with descriptions'],
    ['покажите описания', 'с описаниями'],
  ),

  // Densité
  explicit(
    { density: 'standard' },
    ['boutons normaux', 'affichage compact'],
    ['normal buttons', 'compact view'],
    ['обычные кнопки', 'компактный вид'],
  ),
  explicit(
    { density: 'comfortable' },
    ['boutons plus grands', 'plus gros boutons', 'agrandissez les boutons', 'plus d’espace'],
    ['bigger buttons', 'larger buttons', 'more space'],
    ['крупные кнопки', 'кнопки побольше', 'больше места'],
  ),

  // Parcours guidé
  explicit(
    { journey: 'guided' },
    ['guidez-moi', 'guidez moi', 'pas à pas', 'étape par étape'],
    ['guide me', 'step by step'],
    ['проведите меня', 'по шагам', 'шаг за шагом'],
  ),

  // Besoins devinés
  inferred(
    { textScale: 'large' },
    ["je n'arrive pas à lire", "j'arrive pas à lire", "c'est trop petit", 'je ne vois pas bien'],
    ["i can't read", 'i cannot read', 'too small to read', "i can't see well"],
    ['не могу прочитать', 'слишком мелко', 'плохо вижу'],
  ),
  inferred(
    { highContrast: true },
    ["c'est trop pâle", 'je distingue mal', "l'écran est pâle"],
    ['too faint', 'hard to make out', 'washed out'],
    ['слишком бледно', 'плохо различаю'],
  ),
  inferred(
    { theme: 'dark' },
    ["ça m'éblouit", "l'écran m'éblouit", 'trop lumineux', 'ça fait mal aux yeux'],
    ['too bright', 'hurts my eyes'],
    ['слишком ярко', 'режет глаза'],
  ),
  inferred(
    { density: 'comfortable' },
    ["j'appuie à côté", 'boutons trop petits', 'je rate les boutons'],
    ['i keep missing the buttons', 'buttons are too small', 'i tap the wrong'],
    ['не попадаю по кнопкам', 'кнопки слишком маленькие'],
  ),
  inferred(
    { journey: 'guided' },
    ['je suis perdu', 'je ne comprends pas', 'je ne sais pas comment commander'],
    ["i'm lost", 'i am lost', "i don't understand", "i don't know how to order"],
    ['я запутался', 'я запуталась', 'не понимаю', 'не знаю, как заказать'],
  ),
  inferred(
    { showDescriptions: false },
    ['trop de texte', "c'est trop chargé"],
    ['too much text', 'too cluttered'],
    ['слишком много текста', 'всё перегружено'],
  ),
  inferred(
    { showDescriptions: true },
    ["je ne sais pas ce qu'il y a dedans", "qu'est-ce qu'il y a dedans"],
    ["what's in it", "i don't know what's in"],
    ['что там внутри', 'из чего это'],
  ),
  inferred(
    { showNutrition: true },
    ['combien de calories', 'je fais attention à ma ligne', 'je suis au régime'],
    ['how many calories', "i'm on a diet", 'watching my weight'],
    ['сколько калорий', 'я на диете', 'слежу за фигурой'],
  ),
];
