import { beforeEach, describe, expect, it } from 'vitest';
import {
  chatSettingsSchema,
  DISPLAY_SETTING_NAMES,
  LOCALES,
  type DisplaySettings,
  type Locale,
} from '@pastalavista/shared';
import { SETTING_PHRASES } from '../src/chat/setting-phrases';
import { buildTestContext, type TestContext } from './support';

type Sentences = Record<Locale, string>;

const EXPLICIT: [DisplaySettings, Sentences][] = [
  [
    { highContrast: true },
    { fr: 'Mettez plus de contraste', en: 'More contrast, please', ru: 'Сделайте больше контраст' },
  ],
  [
    { textScale: 'large' },
    { fr: 'Un texte plus grand svp', en: 'Bigger text please', ru: 'Увеличьте шрифт' },
  ],
  [
    { theme: 'dark' },
    { fr: 'Passez en thème sombre', en: 'Use dark mode', ru: 'Включите тёмную тему' },
  ],
  [
    { showNutrition: true },
    { fr: 'Affichez les calories', en: 'Show the calories', ru: 'Покажите калории' },
  ],
  [
    { showDescriptions: false },
    { fr: 'Masquez les descriptions', en: 'Hide the descriptions', ru: 'Уберите описания' },
  ],
  [
    { density: 'comfortable' },
    { fr: 'Des boutons plus grands', en: 'Bigger buttons', ru: 'Кнопки побольше' },
  ],
  [{ journey: 'guided' }, { fr: 'Guidez-moi', en: 'Guide me', ru: 'Покажите по шагам' }],
  [{ language: 'en' }, { fr: 'En anglais', en: 'In English', ru: 'По-английски' }],
  [{ language: 'ru' }, { fr: 'En russe', en: 'In Russian', ru: 'По-русски' }],
  [{ language: 'fr' }, { fr: 'En français', en: 'In French', ru: 'По-французски' }],
];

const INFERRED: [DisplaySettings, Sentences][] = [
  [
    { textScale: 'large' },
    { fr: 'Je n’arrive pas à lire', en: "I can't read this", ru: 'Я плохо вижу' },
  ],
  [{ highContrast: true }, { fr: 'C’est trop pâle', en: 'It is too faint', ru: 'Слишком бледно' }],
  [{ theme: 'dark' }, { fr: 'Ça m’éblouit', en: 'It hurts my eyes', ru: 'Слишком ярко' }],
  [
    { density: 'comfortable' },
    {
      fr: 'J’appuie à côté',
      en: 'I keep missing the buttons',
      ru: 'Я не попадаю по кнопкам',
    },
  ],
  [{ journey: 'guided' }, { fr: 'Je suis perdu', en: 'I am lost', ru: 'Я запутался' }],
  [
    { showDescriptions: false },
    { fr: 'Trop de texte', en: 'Too much text', ru: 'Слишком много текста' },
  ],
  [{ showNutrition: true }, { fr: 'Je suis au régime', en: "I'm on a diet", ru: 'Я на диете' }],
];

const perLocale = (cases: [DisplaySettings, Sentences][]) =>
  cases.flatMap(([settings, sentences]) =>
    LOCALES.map((locale) => ({ locale, message: sentences[locale], settings })),
  );

describe('RuleBasedChatEngine : réglages d’affichage', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = buildTestContext();
  });
  const ask = (message: string, locale: Locale) => ctx.container.chat.reply({ message, locale });

  it.each(perLocale(EXPLICIT))(
    'demande explicite en $locale : « $message »',
    async ({ locale, message, settings }) => {
      const reply = await ask(message, locale);
      expect(reply.intent).toBe('adjust-display');
      expect(reply.settings).toEqual({ settings, origin: 'explicit' });
      expect(chatSettingsSchema.safeParse(reply.settings).success).toBe(true);
    },
  );

  it.each(perLocale(INFERRED))(
    'besoin deviné en $locale : « $message »',
    async ({ locale, message, settings }) => {
      const reply = await ask(message, locale);
      expect(reply.intent).toBe('adjust-display');
      expect(reply.settings).toEqual({ settings, origin: 'inferred' });
    },
  );

  it('chaque réglage de la liste peut être demandé', () => {
    const covered = SETTING_PHRASES.filter(({ origin }) => origin === 'explicit').flatMap(
      ({ settings }) => Object.keys(settings),
    );
    expect(new Set(covered)).toEqual(new Set(DISPLAY_SETTING_NAMES));
  });

  it('« moins de contraste » n’est pas un budget', async () => {
    const reply = await ask('moins de contraste', 'fr');
    expect(reply.settings?.settings).toEqual({ highContrast: false });
    expect(reply.suggestions).toHaveLength(0);
  });

  it('garde la proposition de plat quand le message contient aussi un besoin', async () => {
    const reply = await ask('plus de contraste et des protéines à moins de 12 €', 'fr');
    expect(reply.intent).toBe('recommend');
    expect(reply.suggestions.length).toBeGreaterThan(0);
    expect(reply.settings?.settings).toEqual({ highContrast: true });
  });

  it('un émoji avant la demande ne décale pas le passage retiré', async () => {
    const reply = await ask('🙂🙂 moins de contraste', 'fr');
    expect(reply.intent).toBe('adjust-display');
  });

  it('une demande prime sur un besoin deviné dans le même message', async () => {
    const reply = await ask('je n’arrive pas à lire, mettez plus de contraste', 'fr');
    expect(reply.settings).toEqual({ settings: { highContrast: true }, origin: 'explicit' });
  });

  it.each(['Je veux des protéines', 'montre-moi le menu', 'moins de 12 €', 'un employé'])(
    'n’ajoute aucun réglage à « %s »',
    async (message) => {
      expect((await ask(message, 'fr')).settings).toBeUndefined();
    },
  );
});
