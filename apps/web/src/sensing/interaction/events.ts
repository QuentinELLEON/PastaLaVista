/** D'où vient un retour en arrière. */
export type BackOrigin = 'button' | 'rail' | 'history' | 'revisit';

export type InteractionDetail =
  | { type: 'tap'; repeated?: true }
  | { type: 'missedTap' }
  /** Appuis rapprochés au même endroit ; `count` vaut au moins 2, `spanMs` part du premier. */
  | {
      type: 'repeatedTap';
      count: number;
      spanMs: number;
      x: number;
      y: number;
      onDisabled: boolean;
    }
  /** `condition` : ce que l'élément déclare attendre pour s'activer (`data-sense-condition`). */
  | { type: 'disabledTap'; target: string; condition: string | null }
  | { type: 'back'; origin: BackOrigin }
  /** Changement de sens du défilement ; `distancePx` est la longueur du mouvement abandonné. */
  | { type: 'scrollReversal'; distancePx: number }
  /** Une section vient de quitter l'écran ; `totalMs` cumule ses passages. */
  | { type: 'sectionView'; sectionId: string; visibleMs: number; totalMs: number }
  /** Élément retiré peu après avoir été ajouté. */
  | { type: 'quickRemove'; itemId: string; afterMs: number }
  | { type: 'codeRejected'; reason: 'format' | 'server' }
  /** Durée passée sur l'écran que l'on quitte (`screenId` désigne cet écran). */
  | { type: 'screenDwell'; dwellMs: number };

export type InteractionType = InteractionDetail['type'];

/**
 * Événement d'interaction de la session. Il reste en mémoire : jamais envoyé à l'API,
 * journalisé ni stocké, et il ne contient aucune saisie du client.
 */
export type InteractionEvent = InteractionDetail & { screenId: string; at: number };
