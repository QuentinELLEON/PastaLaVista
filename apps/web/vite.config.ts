import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { DEFAULT_API_URL, connectPolicy } from './src/shared/contentSecurityPolicy.ts';

const ENV_DIR = '../..';

/** Écrit la politique de sécurité dans la page, avec l'adresse d'API réellement configurée. */
function connectPolicyPlugin(apiUrl: string): Plugin {
  return {
    name: 'pastalavista-connect-policy',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: connectPolicy(apiUrl) },
        injectTo: 'head-prepend',
      },
    ],
  };
}

// Les variables VITE_* sont lues depuis le .env à la racine du dépôt
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL(ENV_DIR, import.meta.url)));
  return {
    plugins: [react(), connectPolicyPlugin(env.VITE_API_URL ?? DEFAULT_API_URL)],
    envDir: ENV_DIR,
    server: { port: 5173 },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}', 'test-e2e/**/*.test.{ts,tsx}'],
      setupFiles: ['./test/setup.ts'],
      // Les feuilles de style sont lues telles quelles (test des contrastes des tokens)
      css: { include: [/tokens\.css/] },
    },
  };
});
