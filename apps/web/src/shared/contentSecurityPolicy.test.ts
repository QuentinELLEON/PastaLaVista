import { describe, expect, it } from 'vitest';
import { DEFAULT_API_URL, connectPolicy } from './contentSecurityPolicy';

describe('politique de connexion de la page', () => {
  it('autorise seulement l’application et son API', () => {
    expect(connectPolicy(DEFAULT_API_URL)).toBe(
      "connect-src 'self' blob: data: http://localhost:3001",
    );
    expect(connectPolicy('http://192.168.1.20:3001/api')).toContain('http://192.168.1.20:3001');
  });

  it('n’autorise ni les mesures envoyées par MediaPipe, ni un CDN, ni un joker', () => {
    const sources = connectPolicy(DEFAULT_API_URL).split(' ').slice(1);
    expect(sources).not.toContain('*');
    expect(sources).not.toContain('https:');
    expect(sources.join(' ')).not.toMatch(/googleapis|google|jsdelivr|huggingface/);
  });
});
