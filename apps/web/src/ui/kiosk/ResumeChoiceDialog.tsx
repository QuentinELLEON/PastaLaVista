import { cartItemCount } from '../../domain/cart/cart';
import { formatPrice } from '../../shared/format';
import { useSession } from '../../state/SessionProvider';
import { useOrderTotals } from '../hooks/useOrderTotals';
import { Button } from '../shared/Button';
import { itemCountLabel } from '../shared/countLabels';

export type ResumeChoice = 'merge' | 'replace';

interface Props {
  onChoose: (choice: ResumeChoice) => void;
  onCancel: () => void;
}

/**
 * Demandé AVANT de récupérer la commande du téléphone quand la borne a déjà un panier :
 * rien n'est effacé sans accord, et annuler ne change rien, ni ici ni sur le serveur.
 */
export function ResumeChoiceDialog({ onChoose, onCancel }: Props) {
  const { state, t } = useSession();
  const { totals } = useOrderTotals();
  return (
    <div
      className="k-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="resume-title"
      aria-describedby="resume-description"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel();
      }}
    >
      <div className="k-modal">
        <h2 id="resume-title">{t('resume.title')}</h2>
        <p id="resume-description">
          {t('resume.body', {
            items: itemCountLabel(cartItemCount(state.cart), state.language, t),
            total: formatPrice(totals.totalCents, state.language),
          })}
        </p>
        <Button variant="success" onClick={() => onChoose('merge')}>
          {t('resume.merge')}
        </Button>
        <Button variant="danger" onClick={() => onChoose('replace')}>
          {t('resume.replace')}
        </Button>
        <Button onClick={onCancel} autoFocus>
          {t('resume.cancel')}
        </Button>
      </div>
    </div>
  );
}
