import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import type { Device, OrderLineInput } from '@pastalavista/shared';
import type { Catalog } from '../../domain/catalog/catalog';
import { dietaryIssue } from '../../domain/catalog/dietary';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';
import './dietary.css';

type Lines = readonly Pick<OrderLineInput, 'productId' | 'options'>[];
type Request = { names: string[]; confirm: () => void; payment: boolean; route: string };
const DietaryConfirmation = createContext<{
  open: boolean;
  ask: (request: Omit<Request, 'route'>) => void;
} | null>(null);

export function useDietaryConfirmationOpen(): boolean {
  return useContext(DietaryConfirmation)?.open ?? false;
}

export function useDietaryGuard(catalog: Catalog) {
  const host = useContext(DietaryConfirmation);
  const { state, t } = useSession();
  return (lines: Lines, confirm: () => void, payment = false) => {
    const names = lines.flatMap((line) =>
      dietaryIssue(line, catalog.byId, state.dietaryFilters)
        ? [catalog.byId.get(line.productId)?.name ?? t('diet.unknownProduct')]
        : [],
    );
    if (names.length === 0) confirm();
    else host?.ask({ names: [...new Set(names)], confirm, payment });
  };
}

function ConfirmationDialog({
  request,
  device,
  dismiss,
}: {
  request: Request;
  device: Device;
  dismiss: () => void;
}) {
  const { t } = useSession();
  const dialog = useRef<HTMLDialogElement>(null);
  const [staff, setStaff] = useState(false);
  const title = useId();
  const details = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="diet-dialog"
      data-device={device}
      aria-labelledby={title}
      aria-describedby={details}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <div className="diet-dialog__body">
        <h2 id={title}>{t(request.payment ? 'diet.payTitle' : 'diet.addTitle')}</h2>
        <p id={details}>{t('diet.confirmDetails', { names: request.names.join(', ') })}</p>
        <Button onClick={() => setStaff(true)}>{t('diet.askStaff')}</Button>
        {staff ? <p role="status">{t('diet.staffAdvice')}</p> : null}
        <div className="diet-dialog__actions">
          <Button autoFocus onClick={dismiss}>
            {t('common.back')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              dismiss();
              request.confirm();
            }}
          >
            {t(request.payment ? 'diet.payAnyway' : 'diet.addAnyway')}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

export function DietaryConfirmationProvider({
  children,
  device,
}: {
  children: ReactNode;
  device: Device;
}) {
  const { key } = useLocation();
  const [pending, setPending] = useState<Request | null>(null);
  const request = pending?.route === key ? pending : null;
  return (
    <DietaryConfirmation.Provider
      value={{ open: request !== null, ask: (next) => setPending({ ...next, route: key }) }}
    >
      {children}
      {request ? (
        <ConfirmationDialog request={request} device={device} dismiss={() => setPending(null)} />
      ) : null}
    </DietaryConfirmation.Provider>
  );
}
