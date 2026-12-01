import { Suspense, lazy, useEffect, type ReactElement } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { detectDevice, readDeviceSignals } from './adaptation/context/deviceDetection';
import { DeviceOverrideProvider } from './dev/DeviceOverride';
import { authApi } from './services/api';
import { STORAGE_KEYS } from './shared/constants';
import { SessionProvider, useSession } from './state/SessionProvider';
import { AdaptiveRoot } from './ui/AdaptiveRoot';
import { CatalogGate } from './ui/shared/CatalogGate';
import { HelpTutorialProvider } from './ui/kiosk/help/HelpTutorialProvider';
import { ComposeScreen } from './ui/kiosk/screens/ComposeScreen';
import { FavoritesScreen } from './ui/kiosk/screens/FavoritesScreen';
import { HomeScreen } from './ui/kiosk/screens/HomeScreen';
import { ConceptScreen, LanguageScreen } from './ui/kiosk/screens/LanguageScreens';
import { MenuScreen } from './ui/kiosk/screens/MenuScreen';
import { PayScreen } from './ui/kiosk/screens/PayScreen';
import { DoneScreen, RetrieveScreen } from './ui/kiosk/screens/RetrieveAndDoneScreens';
import { PhoneCompose, PhoneRecap } from './ui/phone/screens/ComposeAndRecap';
import { PhoneHome, PhoneMenu } from './ui/phone/screens/HomeAndMenu';
import { PhoneFavorites } from './ui/phone/screens/PhoneFavorites';
import { PhoneChat, PhoneLogin, PhoneTicket } from './ui/phone/screens/TicketChatLogin';

// Panneau de debug. La condition de DEV_TOOLS_ENABLED est réécrite ici : importée d'un autre
// module, elle n'est pas évaluée à temps et le panneau serait quand même placé dans le build.
const DebugPanel =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true'
    ? lazy(() => import('./dev/DebugPanel'))
    : null;

const gated = (screen: ReactElement) => <CatalogGate>{screen}</CatalogGate>;

function KioskRoutes() {
  const {
    state: { kioskLogin },
  } = useSession();
  useEffect(
    () => () => {
      if (kioskLogin) void authApi.endKioskLoginSession(kioskLogin).catch(() => undefined);
    },
    [kioskLogin],
  );

  return (
    <HelpTutorialProvider>
      <Routes>
        <Route index element={gated(<LanguageScreen />)} />
        <Route path="home" element={gated(<HomeScreen />)} />
        <Route path="favorites" element={gated(<FavoritesScreen />)} />
        <Route path="language" element={gated(<LanguageScreen />)} />
        <Route path="concept" element={gated(<ConceptScreen />)} />
        <Route path="menu" element={gated(<MenuScreen />)} />
        <Route path="compose" element={gated(<ComposeScreen />)} />
        <Route path="pay" element={gated(<PayScreen />)} />
        <Route path="retrieve" element={gated(<RetrieveScreen />)} />
        <Route path="done" element={gated(<DoneScreen />)} />
        <Route path="*" element={<Navigate to="/kiosk" replace />} />
      </Routes>
    </HelpTutorialProvider>
  );
}

function PhoneRoutes() {
  return (
    <Routes>
      <Route index element={gated(<PhoneHome />)} />
      <Route path="login" element={gated(<PhoneLogin />)} />
      <Route path="menu" element={gated(<PhoneMenu />)} />
      <Route path="compose" element={gated(<PhoneCompose />)} />
      <Route path="recap" element={gated(<PhoneRecap />)} />
      <Route path="favorites" element={gated(<PhoneFavorites />)} />
      <Route path="ticket" element={gated(<PhoneTicket />)} />
      <Route path="chat" element={gated(<PhoneChat />)} />
      <Route path="*" element={<Navigate to="/m" replace />} />
    </Routes>
  );
}

/** Racine : redirige selon la détection de l'appareil, ou propose le choix quand rien ne permet de trancher. */
function Launcher() {
  const { pathname, search } = useLocation();
  const { device, reason } = detectDevice(readDeviceSignals(pathname, search, null));
  if (reason !== 'default')
    return <Navigate to={device === 'kiosk' ? `/kiosk${search}` : `/m${search}`} replace />;
  return (
    <div className="launcher">
      <h1>PastaLaVista</h1>
      <p>Appareil non déterminé : choisissez l’interface à ouvrir.</p>
      <Link className="btn btn--primary" to="/kiosk">
        Borne (portrait 810 × 1440)
      </Link>
      <Link className="btn" to="/m">
        Smartphone
      </Link>
    </div>
  );
}

export function App() {
  // Seul le smartphone conserve sa session lors d'un rechargement ; la borne n'enregistre rien (écran public)
  const phoneStart =
    window.location.pathname === '/m' || window.location.pathname.startsWith('/m/');
  return (
    <DeviceOverrideProvider>
      <SessionProvider storageKey={phoneStart ? STORAGE_KEYS.phoneSession : null}>
        <AdaptiveRoot>
          <Routes>
            <Route path="/" element={<Launcher />} />
            <Route path="/kiosk/*" element={<KioskRoutes />} />
            <Route path="/m/*" element={<PhoneRoutes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          {DebugPanel ? (
            <Suspense fallback={null}>
              <DebugPanel />
            </Suspense>
          ) : null}
        </AdaptiveRoot>
      </SessionProvider>
    </DeviceOverrideProvider>
  );
}
