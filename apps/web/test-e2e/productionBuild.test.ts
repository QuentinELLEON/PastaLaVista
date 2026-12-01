// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** Texte propre au panneau de développement, conservé par la minification. */
const PANEL_TEXTS = ['dev-panel', 'Aperçu en IHM standard', 'Dimensions du client'];
const BUILD_TIMEOUT_MS = 60_000;

/** Construit l'application en mémoire, comme `vite build`, et renvoie tout le JavaScript produit. */
async function buildScripts(devTools: string): Promise<string> {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VITE_ENABLE_DEV_TOOLS', devTools);
  const result = await build({
    root: ROOT,
    mode: 'production',
    logLevel: 'silent',
    build: { write: false },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((entry) =>
    'output' in entry ? entry.output : [],
  );
  return outputs.map((chunk) => (chunk.type === 'chunk' ? chunk.code : '')).join('\n');
}

afterEach(() => vi.unstubAllEnvs());

describe('panneau de développement et build de production', () => {
  it(
    'est absent par défaut',
    async () => {
      const scripts = await buildScripts('false');
      expect(scripts.length).toBeGreaterThan(0);
      for (const text of PANEL_TEXTS) expect(scripts).not.toContain(text);
    },
    BUILD_TIMEOUT_MS,
  );

  it(
    'n’y entre que sur demande explicite : le contrôle précédent sait le détecter',
    async () => {
      const scripts = await buildScripts('true');
      for (const text of PANEL_TEXTS) expect(scripts).toContain(text);
    },
    BUILD_TIMEOUT_MS,
  );
});
