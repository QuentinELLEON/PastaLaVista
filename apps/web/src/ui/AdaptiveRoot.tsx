import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { detectDevice, readDeviceSignals } from '../adaptation/context/deviceDetection';
import {
  AdaptationProvider,
  useAdaptation,
  type AdaptationInputs,
} from '../adaptation/provider/AdaptationProvider';
import { useDeviceOverride } from '../dev/DeviceOverride';
import { CatalogProvider } from '../state/CatalogProvider';
import { useSession } from '../state/SessionProvider';
import { requestedSettings } from '../domain/session/displaySettings';
import { SelectionSensing } from './hooks/SelectionSensing';
import { CartPartySensing } from './hooks/CartPartySensing';
import { GlutenFreeChoiceSensing } from './hooks/GlutenFreeChoiceSensing';
import { DietaryConfirmationProvider } from './shared/DietaryConfirmation';
import { AffinityObservationProvider } from './hooks/AffinityObservation';

/** Reporte la configuration d'IHM sur le document : contraste, texte, thème et langue. */
function ThemeSync() {
  const { config } = useAdaptation();
  const { highContrast, textScale, theme } = config.presentation;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.contrast = highContrast ? 'high' : 'normal';
    root.dataset.textScale = textScale;
    root.dataset.theme = theme;
    root.lang = config.language;
  }, [highContrast, textScale, theme, config.language]);
  return null;
}

/** Quand le panneau de debug force un autre appareil, on bascule sur la disposition correspondante (état conservé). */
function DeviceRedirect({ device }: { device: 'kiosk' | 'smartphone' }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { override } = useDeviceOverride();
  const previous = useRef(override);
  useEffect(() => {
    if (previous.current === override) return;
    previous.current = override;
    if (!override) return;
    const onKioskRoute = pathname.startsWith('/kiosk');
    if (device === 'kiosk' && !onKioskRoute) navigate('/kiosk');
    if (device === 'smartphone' && onKioskRoute) navigate('/m');
  }, [override, device, pathname, navigate]);
  return null;
}

/**
 * Relie la session (client, langue, aide, contraste, commande retrouvée) au moteur d'adaptation :
 * c'est le seul endroit qui transforme l'état de l'application en entrées d'adaptation.
 */
export function AdaptiveRoot({ children }: { children: ReactNode }) {
  const { state } = useSession();
  const { pathname, search } = useLocation();
  const { override } = useDeviceOverride();
  const { device } = detectDevice(readDeviceSignals(pathname, search, override));

  const inputs = useMemo<AdaptationInputs>(() => {
    const requested = requestedSettings(state.display);
    return {
      device,
      language: state.language,
      customerId: state.customer?.id ?? null,
      customerOrderCount: state.customer?.orderCount ?? 0,
      helpAnswer: state.helpAnswer,
      paceAnswer: state.paceAnswer,
      helpRequested: state.helpRequested,
      nutritionChoice: requested.showNutrition ?? null,
      dietaryFilters: state.dietaryFilters,
      affinity: state.affinity,
      proteinMode: state.proteinMode,
      nutritionControlsDismissed: state.nutritionControlsDismissed,
      dietaryFiltersUsed: state.dietaryFiltersUsed,
      highContrast: requested.highContrast ?? false,
      requested,
      handoverReceived: state.retrievedFromPhone,
      draftProblem: state.draftProblem,
    };
  }, [device, state]);

  return (
    <AdaptationProvider inputs={inputs}>
      <ThemeSync />
      <SelectionSensing />
      <DeviceRedirect device={device} />
      <CatalogProvider>
        <CartPartySensing />
        <GlutenFreeChoiceSensing />
        <DietaryConfirmationProvider device={device}>
          <AffinityObservationProvider>{children}</AffinityObservationProvider>
        </DietaryConfirmationProvider>
      </CatalogProvider>
    </AdaptationProvider>
  );
}
