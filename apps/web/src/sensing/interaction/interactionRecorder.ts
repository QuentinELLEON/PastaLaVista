import type { BackOrigin, InteractionDetail, InteractionEvent } from './events';
import { ScrollTracker } from './scrollTracker';
import {
  DISABLED_SELECTOR,
  IGNORED_ZONES_SELECTOR,
  INTERACTIVE_SELECTOR,
  REPEATABLE_SELECTOR,
  SENSING_CONFIG,
  type SensingConfig,
} from './sensing.config';

interface Press {
  x: number;
  y: number;
  at: number;
  /** Instant du premier appui de la série. */
  since: number;
  count: number;
}

const INITIAL_SCREEN = 'default';

/**
 * Journal des interactions de la session, sans aucune interprétation : il note ce qui s'est
 * passé, les détecteurs décideront de ce que cela signifie. L'horloge est injectable.
 */
export class InteractionRecorder {
  private log: InteractionEvent[] = [];
  private screenId = INITIAL_SCREEN;
  private screenEnteredAt: number;
  private lastPress: Press | null = null;
  private readonly scroll: ScrollTracker;
  private readonly visibleSince = new Map<string, number>();
  private readonly sectionTotals = new Map<string, number>();
  private readonly addedAt = new Map<string, number>();
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly now: () => number = () => Date.now(),
    private readonly config: SensingConfig = SENSING_CONFIG,
  ) {
    this.screenEnteredAt = this.now();
    this.scroll = new ScrollTracker(config.scrollNoisePx);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Référence stable tant que rien n'est ajouté (compatible avec useSyncExternalStore). */
  events = (): readonly InteractionEvent[] => this.log;

  enterScreen(screenId: string): void {
    if (screenId === this.screenId) return;
    const at = this.now();
    if (this.screenId !== INITIAL_SCREEN) {
      this.record({ type: 'screenDwell', dwellMs: at - this.screenEnteredAt });
    }
    this.screenId = screenId;
    this.screenEnteredAt = at;
    this.lastPress = null;
    this.scroll.reset();
  }

  /** Appui qui commence : seul moment où un élément inactif ou une répétition se voient. */
  pointerDown(target: EventTarget | null, x: number, y: number): void {
    if (!(target instanceof Element) || target.closest(IGNORED_ZONES_SELECTOR)) return;
    const disabled = target.closest(DISABLED_SELECTOR);
    // Appuyer plusieurs fois sur une quantité est attendu ; sur un élément inactif, non
    if (!disabled && target.closest(REPEATABLE_SELECTOR)) this.lastPress = null;
    else this.trackRepetition(x, y, disabled !== null);

    if (disabled) {
      this.record({
        type: 'disabledTap',
        target: this.describe(disabled),
        condition: disabled.getAttribute('data-sense-condition'),
      });
    }
  }

  private trackRepetition(x: number, y: number, onDisabled: boolean): void {
    const at = this.now();
    const last = this.lastPress;
    const repeats =
      last !== null &&
      at - last.at <= this.config.repeatWindowMs &&
      Math.hypot(x - last.x, y - last.y) <= this.config.repeatRadiusPx;
    const since = repeats ? last.since : at;
    const count = repeats ? last.count + 1 : 1;
    this.lastPress = { x, y, at, since, count };
    if (count > 1) {
      this.record({ type: 'repeatedTap', count, spanMs: at - since, x, y, onDisabled });
    }
  }

  /** Appui abouti (doigt, souris ou clavier). */
  click(target: EventTarget | null): void {
    if (!(target instanceof Element) || target.closest(IGNORED_ZONES_SELECTOR)) return;
    // Un élément inactif est déjà noté à l'appui
    if (target.closest(DISABLED_SELECTOR)) return;
    if (!target.closest(INTERACTIVE_SELECTOR)) {
      this.record({ type: 'missedTap' });
      return;
    }
    this.record({ type: 'tap' });
    if (target.closest('[data-sense-back="rail"]')) this.back('rail');
    else if (target.closest('[data-signal="back"]')) this.back('button');
  }

  back(origin: BackOrigin): void {
    this.record({ type: 'back', origin });
  }

  scrolled(container: object, position: number): void {
    const distancePx = this.scroll.move(container, position);
    if (distancePx !== null) this.record({ type: 'scrollReversal', distancePx });
  }

  sectionVisible(sectionId: string, visible: boolean): void {
    const since = this.visibleSince.get(sectionId);
    if (visible) {
      if (since === undefined) this.visibleSince.set(sectionId, this.now());
      return;
    }
    if (since === undefined) return;
    this.visibleSince.delete(sectionId);
    const visibleMs = this.now() - since;
    if (visibleMs < this.config.minSectionVisibleMs) return;
    const totalMs = (this.sectionTotals.get(sectionId) ?? 0) + visibleMs;
    this.sectionTotals.set(sectionId, totalMs);
    this.record({ type: 'sectionView', sectionId, visibleMs, totalMs });
  }

  itemAdded(itemId: string): void {
    this.addedAt.set(itemId, this.now());
  }

  itemRemoved(itemId: string): void {
    const added = this.addedAt.get(itemId);
    this.addedAt.delete(itemId);
    if (added === undefined) return;
    const afterMs = this.now() - added;
    if (afterMs <= this.config.quickRemoveWindowMs) {
      this.record({ type: 'quickRemove', itemId, afterMs });
    }
  }

  codeRejected(reason: 'format' | 'server'): void {
    this.record({ type: 'codeRejected', reason });
  }

  /** Fin de session : plus aucune trace du client précédent. */
  reset(): void {
    this.log = [];
    this.screenId = INITIAL_SCREEN;
    this.screenEnteredAt = this.now();
    this.lastPress = null;
    this.scroll.reset();
    this.visibleSince.clear();
    this.sectionTotals.clear();
    this.addedAt.clear();
    this.emit();
  }

  /** Libellé de l'élément (jamais la valeur d'un champ saisi). */
  private describe(element: Element): string {
    const label = element.getAttribute('aria-label') ?? element.textContent ?? '';
    return label.trim().slice(0, this.config.maxTargetLabelLength) || element.tagName.toLowerCase();
  }

  private record(detail: InteractionDetail): void {
    const event: InteractionEvent = { ...detail, screenId: this.screenId, at: this.now() };
    this.log = [...this.log, event].slice(-this.config.maxEvents);
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
