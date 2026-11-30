import type { Party, PresenceSensor } from '../sensing/presence/PresenceSensor';

export class SimulatedPresenceSensor implements PresenceSensor {
  private readonly listeners = new Set<(party: Party) => void>();

  subscribe(onReading: (party: Party) => void): () => void {
    this.listeners.add(onReading);
    onReading('unknown');
    return () => {
      this.listeners.delete(onReading);
    };
  }

  emit(party: Party): void {
    for (const listener of this.listeners) listener(party);
  }
}
