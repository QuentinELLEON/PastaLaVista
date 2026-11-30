interface Run {
  start: number;
  /** Point le plus loin atteint dans le sens courant. */
  extremum: number;
  direction: -1 | 0 | 1;
}

/** Repère les changements de sens d'un défilement, zone par zone. */
export class ScrollTracker {
  private runs = new WeakMap<object, Run>();

  constructor(private readonly noisePx: number) {}

  /** Renvoie la longueur du mouvement abandonné quand le sens change, sinon null. */
  move(container: object, position: number): number | null {
    const run = this.runs.get(container);
    if (!run) {
      this.runs.set(container, { start: position, extremum: position, direction: 0 });
      return null;
    }
    if (run.direction === 0) {
      if (Math.abs(position - run.start) >= this.noisePx) {
        run.direction = position > run.start ? 1 : -1;
        run.extremum = position;
      }
      return null;
    }
    const progress = (position - run.extremum) * run.direction;
    if (progress > 0) run.extremum = position;
    if (-progress < this.noisePx) return null;

    const abandoned = Math.abs(run.extremum - run.start);
    run.start = run.extremum;
    run.extremum = position;
    run.direction = run.direction === 1 ? -1 : 1;
    return abandoned;
  }

  reset(): void {
    this.runs = new WeakMap();
  }
}
