export type Party = 'unknown' | 'alone' | 'accompanied';

export interface PresenceSensor {
  subscribe(onReading: (party: Party) => void): () => void;
}

export const disabledPresenceSensor: PresenceSensor = {
  subscribe(onReading) {
    onReading('unknown');
    return () => undefined;
  },
};
