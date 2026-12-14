import type { InteractionEvent } from '../../sensing/interaction/events';
import { actionReferenceMs } from '../../usermodel/klm/reference';
import { THRESHOLDS, type Thresholds } from '../rules/thresholds.config';
import { NO_STUMBLES, type Signals, type Stumbles } from './types';

export type Listener = () => void;

/**
 * Collecte les signaux de comportement (délais entre actions, retours, taps ratés, durée sur l'écran).
 * L'horloge est injectable pour des tests déterministes. Aucune donnée ne quitte la session.
 */
export class SignalCollector {
  private delays: Signals['actionDelays'] = [];
  private cleanDelays: Signals['cleanActionDelays'] = [];
  private backCount = 0;
  private missedCount = 0;
  private stumbles: Stumbles = NO_STUMBLES;
  private screenId = 'default';
  private screenEnteredAt: number;
  private lastActionAt: number;
  private readonly listeners = new Set<Listener>();

  constructor(
    private readonly now: () => number = () => Date.now(),
    private readonly thresholds: Thresholds = THRESHOLDS,
  ) {
    this.screenEnteredAt = this.now();
    this.lastActionAt = this.screenEnteredAt;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Changement d'écran : le chronomètre de l'écran repart (le temps avant le premier tap est mesuré). */
  enterScreen(screenId: string): void {
    this.screenId = screenId;
    this.screenEnteredAt = this.now();
    this.emit();
  }

  /** Transforme les faits du journal L03 en signaux sans relire le DOM. */
  observe(events: readonly InteractionEvent[]): void {
    let changed = false;
    for (const event of events) {
      switch (event.type) {
        case 'tap':
          this.recordAction(event.at, !event.repeated);
          break;
        case 'back':
          this.backCount += 1;
          this.cleanDelays = [];
          break;
        case 'missedTap':
          this.missedCount += 1;
          this.cleanDelays = [];
          break;
        case 'repeatedTap':
          this.count('repeatedTaps');
          this.cleanDelays = [];
          break;
        case 'disabledTap':
          this.count('disabledTaps');
          this.cleanDelays = [];
          break;
        case 'codeRejected':
          this.count('rejectedCodes');
          this.cleanDelays = [];
          break;
        case 'scrollReversal':
          this.count('scrollReversals');
          break;
        case 'quickRemove':
          this.count('quickRemoves');
          break;
        default:
          continue;
      }
      changed = true;
    }
    if (changed) this.emit();
  }

  snapshot(): Signals {
    return {
      actionDelays: this.delays,
      cleanActionDelays: this.cleanDelays,
      backAndForth: this.backCount,
      missedTaps: this.missedCount,
      screenDwellMs: this.now() - this.screenEnteredAt,
      stumbles: this.stumbles,
    };
  }

  reset(): void {
    this.delays = [];
    this.cleanDelays = [];
    this.backCount = 0;
    this.missedCount = 0;
    this.stumbles = NO_STUMBLES;
    this.lastActionAt = this.now();
    this.screenEnteredAt = this.lastActionAt;
    this.emit();
  }

  /** Outil de démonstration : injecte des signaux sans attendre un vrai comportement. */
  inject(partial: Partial<Pick<Signals, 'actionDelays' | 'backAndForth' | 'missedTaps'>>): void {
    if (partial.actionDelays) this.delays = partial.actionDelays;
    if (partial.backAndForth !== undefined) this.backCount = partial.backAndForth;
    if (partial.missedTaps !== undefined) this.missedCount = partial.missedTaps;
    this.emit();
  }

  private count(kind: keyof Stumbles): void {
    this.stumbles = { ...this.stumbles, [kind]: this.stumbles[kind] + 1 };
  }

  private recordAction(at: number, clean: boolean): void {
    const sample = {
      delayMs: Math.max(0, at - Math.max(this.lastActionAt, this.screenEnteredAt)),
      referenceMs: actionReferenceMs(this.screenId, this.thresholds.klmScreens),
    };
    this.lastActionAt = at;
    this.delays = [...this.delays, sample].slice(-this.thresholds.slowness.windowSize);
    this.cleanDelays = clean
      ? [...this.cleanDelays, sample].slice(-this.thresholds.pace.windowSize)
      : [];
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
