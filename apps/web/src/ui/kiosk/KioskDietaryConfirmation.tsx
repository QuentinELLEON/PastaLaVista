import { useId } from 'react';
import {
  DietaryConfirmationContent,
  useDietaryConfirmationRequest,
} from '../shared/DietaryConfirmation';
import { KioskDialog } from './KioskDialog';

/** Confirmation d'un produit signalé par un filtre alimentaire, dans le cadre de la borne. */
export function KioskDietaryConfirmation() {
  const { request, dismiss } = useDietaryConfirmationRequest();
  const title = useId();
  const details = useId();
  if (!request) return null;
  return (
    <KioskDialog
      className="diet-dialog"
      labelledBy={title}
      describedBy={details}
      onCancel={dismiss}
    >
      <DietaryConfirmationContent
        request={request}
        dismiss={dismiss}
        titleId={title}
        detailsId={details}
      />
    </KioskDialog>
  );
}
