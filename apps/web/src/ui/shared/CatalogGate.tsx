import type { ReactNode } from 'react';
import { useCatalogState } from '../../state/CatalogProvider';
import { useT } from '../../state/SessionProvider';
import { Button } from './Button';

/** N'affiche l'écran que lorsque le catalogue est chargé ; sinon chargement ou erreur avec relance. */
export function CatalogGate({ children }: { children: ReactNode }) {
  const { catalog, status, reload } = useCatalogState();
  const t = useT();
  if (catalog) return <>{children}</>;
  return (
    <div className="screen-center" role={status === 'error' ? 'alert' : 'status'}>
      {status !== 'error' ? (
        <span className="fork-load" aria-hidden="true">
          <svg
            width="48"
            height="48"
            viewBox="0 0 32 32"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
          >
            <path d="M11 1v10q5 6 10 0V1M16 1v30M4 13q6-4 12 0t12 0M6 17q5-4 10 0t10 0" />
          </svg>
        </span>
      ) : null}
      <p style={{ fontWeight: 800 }}>{status === 'error' ? t('error.api') : t('common.loading')}</p>
      {status === 'error' ? (
        <Button variant="primary" onClick={reload}>
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}
