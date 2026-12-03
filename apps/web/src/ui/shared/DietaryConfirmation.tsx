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
export type DietaryRequest = Omit<Request, 'route'>;
const DietaryConfirmation = createContext<{
  request: DietaryRequest | null;
  ask: (request: DietaryRequest) => void;
  dismiss: () => void;
} | null>(null);

export function useDietaryConfirmationOpen(): boolean {
  return useContext(DietaryConfirmation)?.request != null;
}

/** Demande en attente, pour l'appareil qui l'affiche lui-même (la borne, dans son cadre). */
export function useDietaryConfirmationRequest() {
  const host = useContext(DietaryConfirmation);
  return { request: host?.request ?? null, dismiss: host?.dismiss ?? (() => undefined) };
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

/** Contenu de la confirmation, partagé par la boîte du smartphone et celle de la borne. */
export function DietaryConfirmationContent({
  request,
  dismiss,
  titleId,
  detailsId,
}: {
  request: DietaryRequest;
  dismiss: () => void;
  titleId: string;
  detailsId: string;
}) {
  const { t } = useSession();
  const [staff, setStaff] = useState(false);
  return (
    <div className="diet-dialog__body">
      <h2 id={titleId}>{t(request.payment ? 'diet.payTitle' : 'diet.addTitle')}</h2>
      <p id={detailsId}>{t('diet.confirmDetails', { names: request.names.join(', ') })}</p>
      <Button onClick={() => setStaff(true)}>{t('diet.askStaff')}</Button>
      {staff ? <p role="status">{t('diet.staffAdvice')}</p> : null}
      <div className="diet-dialog__actions">
        {/* autoFocus : boîte native du smartphone ; data-initial-focus : boîte de la borne */}
        <Button autoFocus data-initial-focus onClick={dismiss}>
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
  );
}

/** Smartphone : boîte native, la page n'est pas mise à l'échelle. */
function PhoneConfirmationDialog({
  request,
  dismiss,
}: {
  request: DietaryRequest;
  dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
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
      aria-labelledby={title}
      aria-describedby={details}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <DietaryConfirmationContent
        request={request}
        dismiss={dismiss}
        titleId={title}
        detailsId={details}
      />
    </dialog>
  );
}

/** La borne rend la boîte dans son cadre mis à l'échelle (`KioskDietaryConfirmation`). */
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
  const dismiss = () => setPending(null);
  return (
    <DietaryConfirmation.Provider
      value={{ request, ask: (next) => setPending({ ...next, route: key }), dismiss }}
    >
      {children}
      {request && device !== 'kiosk' ? (
        <PhoneConfirmationDialog request={request} dismiss={dismiss} />
      ) : null}
    </DietaryConfirmation.Provider>
  );
}
