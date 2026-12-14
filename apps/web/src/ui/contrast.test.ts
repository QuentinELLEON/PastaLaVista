import { describe, expect, it } from 'vitest';
import tokensCss from './tokens.css?raw';

/** Vérifie les contrastes WCAG AA des couples texte/fond réellement utilisés (tokens.css). */
function readBlock(selector: string): Record<string, string> {
  const escaped = selector.replace(/[[\]']/g, '\\$&');
  const block = new RegExp(`^${escaped} \\{([^}]*)\\}`, 'm').exec(tokensCss)?.[1];
  if (block === undefined) throw new Error(`Bloc ${selector} absent de tokens.css`);
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(
    /--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6}|var\(--[a-z0-9-]+\))\s*;/g,
  )) {
    tokens[match[1] as string] = (match[2] as string).toLowerCase();
  }
  return tokens;
}

/** Applique les blocs dans l'ordre de la cascade, puis remplace les renvois var(--jeton). */
function cascade(...selectors: string[]): Record<string, string> {
  const merged = Object.assign({}, ...selectors.map(readBlock)) as Record<string, string>;
  return Object.fromEntries(
    Object.entries(merged).map(([name, value]) => [
      name,
      value.startsWith('var(') ? (merged[value.slice(6, -1)] as string) : value,
    ]),
  );
}

const HIGH = "[data-contrast='high']";
const DARK = "[data-theme='dark']";
const THEMES = {
  clair: cascade(':root'),
  'clair, contraste élevé': cascade(':root', HIGH),
  sombre: cascade(':root', DARK),
  'sombre, contraste élevé': cascade(':root', DARK, HIGH, `${DARK}${HIGH}`),
};

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

function ratio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((light as number) + 0.05) / ((dark as number) + 0.05);
}

const AA_TEXT = 4.5;
const AA_COMPONENT = 3;
const WHITE = '#ffffff';

const PAIRS: Array<[string, string, string]> = [
  ['texte sur fond', 'ink', 'bg'],
  ['texte sur carte', 'ink', 'surface'],
  ['texte atténué sur fond', 'muted', 'bg'],
  ['texte atténué sur carte', 'muted', 'surface'],
  ['rouge (bouton danger, prix) sur carte', 'red', 'surface'],
  ['vert (nutrition, succès) sur carte', 'green', 'surface'],
  ['vert sur vert pâle (badges kcal)', 'green', 'green-soft'],
  ['texte sur rouge pâle (sélection)', 'ink', 'red-soft'],
  ['texte sur accent pâle (visuels)', 'ink', 'accent-soft'],
  ['aplat inversé (onglet ou bulle choisis)', 'surface', 'ink'],
  ['bouton principal, texte sur rouge', 'on-accent', 'red'],
  ['bouton de succès et terminal actif', 'on-accent', 'green'],
  ['bandeau d’accueil', 'on-hero', 'hero'],
];

/** Barres sombres de la borne : leur texte reste blanc dans tous les thèmes. */
const WHITE_ON = ['chrome', 'ink-2'];

describe.each(Object.entries(THEMES))('contrastes WCAG AA, thème %s', (_theme, tokens) => {
  const color = (name: string) => tokens[name] as string;

  it.each(PAIRS)('%s (4,5:1)', (_label, foreground, background) => {
    expect(ratio(color(foreground), color(background))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(WHITE_ON)('texte blanc sur %s (4,5:1)', (background) => {
    expect(ratio(WHITE, color(background))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('l’indicateur de focus est visible sur le fond et les cartes (3:1)', () => {
    expect(ratio(color('focus'), color('bg'))).toBeGreaterThanOrEqual(AA_COMPONENT);
    expect(ratio(color('focus'), color('surface'))).toBeGreaterThanOrEqual(AA_COMPONENT);
  });
});

describe('contraste élevé', () => {
  it.each([
    ['clair', THEMES.clair, THEMES['clair, contraste élevé']],
    ['sombre', THEMES.sombre, THEMES['sombre, contraste élevé']],
  ])('rend le texte atténué plus contrasté en thème %s', (_theme, standard, high) => {
    expect(ratio(high.muted as string, high.bg as string)).toBeGreaterThan(
      ratio(standard.muted as string, standard.bg as string),
    );
  });
});
