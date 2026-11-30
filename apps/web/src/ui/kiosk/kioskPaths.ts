/** Routes de la borne. La racine est le choix de la langue : chaque nouvelle commande commence là. */
export const KIOSK_PATHS = {
  start: '/kiosk',
  language: '/kiosk/language',
  concept: '/kiosk/concept',
  home: '/kiosk/home',
  menu: '/kiosk/menu',
  favorites: '/kiosk/favorites',
  compose: '/kiosk/compose',
  pay: '/kiosk/pay',
  retrieve: '/kiosk/retrieve',
} as const;
