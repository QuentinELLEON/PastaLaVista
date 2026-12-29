import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
const api = 'http://127.0.0.1:3101';
export default defineConfig({
  testDir: './browser',
  workers: 1,
  snapshotPathTemplate: '{testDir}/../visual-baselines/{platform}/{arg}{ext}',
  use: { baseURL, channel: process.env.PLV_BROWSER, locale: 'fr-FR' },
  webServer: [
    {
      command: 'npm run dev -w @pastalavista/api',
      cwd: '../..',
      port: 3101,
      env: { API_PORT: '3101', API_CORS_ORIGINS: baseURL, LOG_LEVEL: 'silent' },
    },
    {
      command:
        'npm run build -- --outDir dist/browser && npm run preview -- --outDir dist/browser --host 127.0.0.1 --port 4173 --strictPort',
      url: baseURL,
      env: { VITE_API_URL: api },
      timeout: 120000,
    },
  ],
});
