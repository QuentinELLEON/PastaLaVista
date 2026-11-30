import { beforeEach, describe, expect, it } from 'vitest';
import { attachInteractionListeners } from './domListeners';
import type { InteractionEvent, InteractionType } from './events';
import { InteractionRecorder } from './interactionRecorder';
import { SENSING_CONFIG } from './sensing.config';

let now = 0;
let recorder: InteractionRecorder;
const advance = (ms: number) => (now += ms);
const ofType = <T extends InteractionType>(type: T) =>
  recorder.events().filter((event) => event.type === type) as Array<
    Extract<InteractionEvent, { type: T }>
  >;
const element = (id: string) => document.getElementById(id);

beforeEach(() => {
  now = 0;
  recorder = new InteractionRecorder(() => now);
  document.body.innerHTML = `
    <div id="dead"></div>
    <button id="ok">OK</button>
    <button id="off" disabled>Étape suivante</button>
    <button id="back" data-signal="back">Retour</button>
    <button id="rail" data-sense-back="rail">1 Pâtes</button>
    <div data-help-offer><button id="help">Aide</button></div>
    <div data-sense-repeatable>
      <button id="plus">+</button>
      <button id="max" disabled data-sense-condition="max-quantity">+</button>
    </div>
    <input id="typed-free" />
    <div data-dev-tools><button id="dev">Dev</button></div>
    <input id="typed" value="PL-4821" aria-disabled="true" aria-label="Code" />`;
});

describe('appuis', () => {
  it('distingue un appui sur un bouton et un appui dans le vide', () => {
    recorder.click(element('ok'));
    recorder.click(element('dead'));
    expect(recorder.events().map((event) => event.type)).toEqual(['tap', 'missedTap']);
  });

  it('note les retours par bouton et par le rail', () => {
    recorder.click(element('back'));
    recorder.click(element('rail'));
    expect(ofType('back').map((event) => event.origin)).toEqual(['button', 'rail']);
  });

  it('compte les appuis répétés au même endroit dans le délai', () => {
    recorder.pointerDown(element('ok'), 100, 100);
    advance(300);
    recorder.pointerDown(element('ok'), 105, 102);
    advance(300);
    recorder.pointerDown(element('ok'), 101, 99);
    expect(ofType('repeatedTap').map((event) => [event.count, event.spanMs])).toEqual([
      [2, 300],
      [3, 600],
    ]);
  });

  it('ne compte pas les répétitions attendues : quantité, tuile « + », saisie', () => {
    for (const id of ['plus', 'typed-free']) {
      for (let tap = 0; tap < 3; tap += 1) recorder.pointerDown(element(id), 10, 10);
    }
    expect(ofType('repeatedTap')).toEqual([]);
  });

  it('note la condition déclarée par un élément inactif, même sur une quantité', () => {
    recorder.pointerDown(element('max'), 10, 10);
    recorder.pointerDown(element('max'), 10, 10);
    expect(ofType('disabledTap').map((event) => event.condition)).toEqual([
      'max-quantity',
      'max-quantity',
    ]);
    expect(ofType('repeatedTap').map((event) => event.onDisabled)).toEqual([true]);
  });

  it('ne parle pas de répétition si l’appui est plus tard ou ailleurs', () => {
    recorder.pointerDown(element('ok'), 100, 100);
    advance(SENSING_CONFIG.repeatWindowMs + 1);
    recorder.pointerDown(element('ok'), 100, 100);
    recorder.pointerDown(element('ok'), 100 + SENSING_CONFIG.repeatRadiusPx * 2, 100);
    expect(ofType('repeatedTap')).toEqual([]);
  });

  it('note un élément inactif à l’appui, sans jamais lire la valeur saisie', () => {
    recorder.pointerDown(element('off'), 0, 0);
    advance(5000);
    recorder.pointerDown(element('typed'), 500, 500);
    recorder.click(element('typed'));
    expect(ofType('disabledTap').map((event) => event.target)).toEqual(['Étape suivante', 'Code']);
    expect(ofType('tap')).toEqual([]);
    expect(JSON.stringify(recorder.events())).not.toContain('PL-4821');
  });

  it('ignore l’aide et les outils de développement', () => {
    for (const id of ['help', 'dev']) {
      recorder.pointerDown(element(id), 0, 0);
      recorder.click(element(id));
    }
    expect(recorder.events()).toEqual([]);
  });

  it('les écouteurs de la page alimentent le journal, puis se débranchent', () => {
    const detach = attachInteractionListeners(recorder);
    element('off')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    element('ok')!.click();
    window.dispatchEvent(new PopStateEvent('popstate'));
    detach();
    element('ok')!.click();
    expect(recorder.events().map((event) => event.type)).toEqual(['disabledTap', 'tap', 'back']);
  });
});

describe('défilement', () => {
  it('note chaque changement de sens avec la longueur du mouvement abandonné', () => {
    const zone = {};
    for (const position of [0, 100, 300, 120, 90, 400]) recorder.scrolled(zone, position);
    expect(ofType('scrollReversal').map((event) => event.distancePx)).toEqual([300, 210]);
  });

  it('ignore les tremblements et sépare les zones', () => {
    const [first, second] = [{}, {}];
    for (const position of [0, 100, 90, 130]) recorder.scrolled(first, position);
    recorder.scrolled(second, 500);
    recorder.scrolled(second, 560);
    expect(ofType('scrollReversal')).toEqual([]);
  });
});

describe('écrans, sections, sélections et code', () => {
  it('mesure la durée passée sur l’écran quitté', () => {
    recorder.enterScreen('home');
    advance(4000);
    recorder.enterScreen('home');
    advance(1000);
    recorder.enterScreen('menu');
    expect(ofType('screenDwell')).toMatchObject([{ screenId: 'home', dwellMs: 5000 }]);
  });

  it('cumule la visibilité d’une section et ignore un passage trop bref', () => {
    for (const duration of [2000, 100, 3000]) {
      recorder.sectionVisible('menu:cat', true);
      advance(duration);
      recorder.sectionVisible('menu:cat', false);
    }
    expect(ofType('sectionView').map((event) => [event.visibleMs, event.totalMs])).toEqual([
      [2000, 2000],
      [3000, 5000],
    ]);
  });

  it('note un retrait rapide, pas un retrait tardif ni celui d’un élément jamais ajouté', () => {
    recorder.itemAdded('a');
    advance(1000);
    recorder.itemRemoved('a');
    recorder.itemAdded('b');
    advance(SENSING_CONFIG.quickRemoveWindowMs + 1);
    recorder.itemRemoved('b');
    recorder.itemRemoved('c');
    expect(ofType('quickRemove')).toMatchObject([{ itemId: 'a', afterMs: 1000 }]);
  });

  it('note un code refusé', () => {
    recorder.codeRejected('format');
    expect(ofType('codeRejected')).toMatchObject([{ reason: 'format' }]);
  });
});

describe('mémoire de session', () => {
  it('garde un nombre limité d’événements', () => {
    for (let i = 0; i < SENSING_CONFIG.maxEvents + 20; i += 1) recorder.codeRejected('format');
    expect(recorder.events()).toHaveLength(SENSING_CONFIG.maxEvents);
  });

  it('oublie tout à la fin de la session et prévient les abonnés', () => {
    let notified = 0;
    recorder.subscribe(() => (notified += 1));
    recorder.itemAdded('a');
    recorder.sectionVisible('menu:cat', true);
    recorder.codeRejected('format');
    recorder.reset();
    recorder.itemRemoved('a');
    recorder.sectionVisible('menu:cat', false);
    expect(recorder.events()).toEqual([]);
    expect(notified).toBe(2);
  });

  it('ne stocke rien dans le navigateur', () => {
    recorder.enterScreen('home');
    recorder.click(element('ok'));
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
  });
});
