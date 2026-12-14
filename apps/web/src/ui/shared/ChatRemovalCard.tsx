import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';

export interface Removal {
  lineIds: string[];
  done: boolean;
}

interface Props {
  removal: Removal;
  onConfirm: (lineIds: string[]) => void;
}

/** Retrait demandé dans la conversation : rien ne quitte le panier sans un appui. */
export function ChatRemovalCard({ removal, onConfirm }: Props) {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const lines = state.cart.filter((line) => removal.lineIds.includes(line.id));
  const title = removal.done
    ? t('chat.removal.done')
    : t(lines.length ? 'chat.removal.question' : 'chat.removal.none');

  return (
    <div className="suggestion" role="group" aria-label={title}>
      <b>{title}</b>
      {!removal.done && lines.length ? (
        <>
          <ul className="chat__settings">
            {lines.map((line) => (
              <li key={line.id}>
                {line.quantity} × {catalog.byId.get(line.productId)?.name ?? line.productId}
              </li>
            ))}
          </ul>
          <div className="suggestion__actions">
            <Button variant="primary" grow onClick={() => onConfirm(lines.map(({ id }) => id))}>
              {t('chat.removal.confirm')}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
