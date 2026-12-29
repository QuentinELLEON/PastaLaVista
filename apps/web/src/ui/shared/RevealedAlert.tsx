import { PinoAssistant } from './PinoAssistant';
import { useEffect, useRef } from 'react';

/**
 * Erreur déclenchée par un bouton de la barre du bas, mais écrite dans la zone défilante : on
 * l'amène à l'écran, sinon le bouton semble ne rien faire.
 */
export function RevealedAlert({
  message,
  className,
}: {
  message: string | null;
  className: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView?.({ block: 'center' });
  }, [message]);
  return message ? (
    <p ref={ref} className={className} role="alert">
      {message}
      <PinoAssistant pose="error" />
    </p>
  ) : null;
}
