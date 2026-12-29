import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// Le premier affichage inclut le chargement à la demande du module de l'appareil.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  // Les tests de construction tournent sous Node, sans page à nettoyer
  if (typeof window === 'undefined') return;
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});
