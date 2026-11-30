import { describe, expect, it } from 'vitest';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import type { InteractionDetail, InteractionEvent } from '../../sensing/interaction/events';
import { detectDifficulty } from './difficulty';

const at = (time: number, detail: InteractionDetail): InteractionEvent => ({
  ...detail,
  screenId: 'compose:pasta',
  at: time,
});
const detect = (...events: InteractionEvent[]) =>
  detectDifficulty(events, THRESHOLDS.difficulties)?.kind ?? null;

const repeated = (count: number, spanMs: number, onDisabled = false): InteractionDetail => ({
  type: 'repeatedTap',
  count,
  spanMs,
  x: 10,
  y: 20,
  onDisabled,
});
const blockedTap = (condition: string | null): InteractionDetail => ({
  type: 'disabledTap',
  target: 'Étape suivante',
  condition,
});
const reversal = (distancePx: number): InteractionDetail => ({
  type: 'scrollReversal',
  distancePx,
});
const quickRemove: InteractionDetail = { type: 'quickRemove', itemId: 'a', afterMs: 1000 };
const rejected: InteractionDetail = { type: 'codeRejected', reason: 'format' };
const departure: InteractionDetail = { type: 'screenDwell', dwellMs: 60_000 };

describe('appuis répétés', () => {
  it('3 appuis au même endroit en 1 s : aide, avec l’endroit touché', () => {
    const difficulty = detectDifficulty([at(900, repeated(3, 900))], THRESHOLDS.difficulties);
    expect(difficulty).toMatchObject({ kind: 'repeated-tap', point: { x: 10, y: 20 } });
  });

  it('rien avec 2 appuis, des appuis trop étalés ou sur un élément inactif', () => {
    expect(detect(at(500, repeated(2, 500)))).toBeNull();
    expect(detect(at(1400, repeated(3, 1400)))).toBeNull();
    expect(detect(at(500, repeated(3, 500, true)))).toBeNull();
  });
});

describe('élément inactif', () => {
  it('2 appuis : la condition manquante est identifiée', () => {
    const log = [at(0, blockedTap('choose-pasta')), at(4000, blockedTap('choose-pasta'))];
    expect(detectDifficulty(log, THRESHOLDS.difficulties)).toMatchObject({
      kind: 'disabled-element',
      condition: 'choose-pasta',
    });
  });

  it('rien pour un seul appui, deux conditions différentes ou sans condition déclarée', () => {
    expect(detect(at(0, blockedTap('choose-pasta')))).toBeNull();
    expect(detect(at(0, blockedTap('choose-pasta')), at(1, blockedTap('choose-sauce')))).toBeNull();
    expect(detect(at(0, blockedTap(null)), at(1, blockedTap(null)))).toBeNull();
  });

  it('un appui d’une visite précédente de l’écran ne compte pas', () => {
    const log = [
      at(0, blockedTap('choose-pasta')),
      at(1, departure),
      at(2, blockedTap('choose-pasta')),
    ];
    expect(detect(...log)).toBeNull();
  });
});

describe('défilement hésitant', () => {
  it('3 allers-retours d’au moins 150 px en 10 s, sans rien toucher', () => {
    expect(detect(at(0, reversal(150)), at(4000, reversal(300)), at(10_000, reversal(200)))).toBe(
      'hesitant-scroll',
    );
  });

  it('rien si trop courts, trop lents ou entrecoupés d’un choix', () => {
    expect(detect(at(0, reversal(149)), at(1, reversal(300)), at(2, reversal(300)))).toBeNull();
    expect(
      detect(at(0, reversal(300)), at(5000, reversal(300)), at(10_001, reversal(300))),
    ).toBeNull();
    expect(
      detect(
        at(0, reversal(300)),
        at(1, reversal(300)),
        at(2, { type: 'tap' }),
        at(3, reversal(300)),
      ),
    ).toBeNull();
  });
});

describe('ajouts puis retraits', () => {
  it('2 retraits rapides, même d’un écran à l’autre', () => {
    expect(detect(at(0, quickRemove), at(1, departure), at(2, quickRemove))).toBe('add-remove');
  });

  it('un seul ne suffit pas', () => {
    expect(detect(at(0, quickRemove))).toBeNull();
  });
});

describe('code refusé', () => {
  it('2 refus sur le même écran', () => {
    expect(detect(at(0, rejected), at(1, { type: 'codeRejected', reason: 'server' }))).toBe(
      'rejected-code',
    );
  });

  it('un seul refus ne suffit pas', () => {
    expect(detect(at(0, rejected))).toBeNull();
  });
});

describe('ce qui ne déclenche jamais d’aide', () => {
  it('la lenteur seule (D11) : de longues durées sans incident', () => {
    const log = [
      at(0, { type: 'tap' }),
      at(60_000, departure),
      at(200_000, { type: 'tap' }),
      at(400_000, departure),
    ];
    log.forEach((_, index) => expect(detect(...log.slice(0, index + 1))).toBeNull());
  });

  it('seul le dernier événement compte : un seuil déjà franchi ne se redéclenche pas', () => {
    expect(detect(at(0, quickRemove), at(1, quickRemove), at(2, { type: 'tap' }))).toBeNull();
    expect(detect()).toBeNull();
  });
});
