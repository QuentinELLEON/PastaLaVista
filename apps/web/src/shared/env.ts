import { DEFAULT_API_URL } from './contentSecurityPolicy';

export const API_URL: string = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
export const DEFAULT_KIOSK_ID: string = import.meta.env.VITE_DEFAULT_KIOSK_ID ?? 'kiosk-01';
/** Panneau de debug et simulateurs : jamais actifs en production sauf demande explicite. */
export const DEV_TOOLS_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true';
export type EngineMode = 'rules' | 'ai';
/** Solution d'adaptation au démarrage : les règles, sauf demande explicite. */
export const ADAPTATION_ENGINE: EngineMode =
  import.meta.env.VITE_ADAPTATION_ENGINE === 'ai' ? 'ai' : 'rules';
