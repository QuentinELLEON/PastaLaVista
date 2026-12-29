import { useState, type ReactNode } from 'react';
import { PastaArt } from './KitchenArt';

/** L'illustration s'efface indépendamment de la mise à jour immédiate du panier. */
export function Receipt({ children }: { children: ReactNode }) {
  const [removal, setRemoval] = useState<{ x: number; y: number; id: number } | null>(null);
  return (
    <div
      className="receipt"
      onClickCapture={(event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('[data-remove-line]');
        if (!button) return;
        const origin = event.currentTarget.getBoundingClientRect();
        const point = button.getBoundingClientRect();
        setRemoval({ x: point.left - origin.left, y: point.top - origin.top, id: event.timeStamp });
      }}
    >
      <div className="receipt-stamp" aria-hidden="true">
        PastaLaVista
      </div>
      {children}
      {removal ? (
        <span
          aria-hidden="true"
          key={removal.id}
          className="receipt-removal"
          style={{ left: removal.x, top: removal.y }}
          onAnimationEnd={() => setRemoval(null)}
        >
          <PastaArt />
        </span>
      ) : null}
    </div>
  );
}
