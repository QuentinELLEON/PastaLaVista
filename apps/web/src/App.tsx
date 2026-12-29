import { Logo } from './ui/shared/Icon';
import { Suspense, lazy } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { detectDevice, readDeviceSignals } from './adaptation/context/deviceDetection';
import { DeviceOverrideProvider } from './dev/DeviceOverride';
import { STORAGE_KEYS } from './shared/constants';
import { SessionProvider, useT } from './state/SessionProvider';
import { AdaptiveRoot } from './ui/AdaptiveRoot';
const KioskRoutes = lazy(() => import('./ui/kiosk/KioskRoutes'));
const PhoneRoutes = lazy(() => import('./ui/phone/PhoneRoutes'));

function Loading() {
  const t = useT();
  return (
    <div className="screen-center" role="status">
      {t('common.loading')}
    </div>
  );
}

// Panneau de debug. La condition de DEV_TOOLS_ENABLED est réécrite ici : importée d'un autre
// module, elle n'est pas évaluée à temps et le panneau serait quand même placé dans le build.
const DebugPanel =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true'
    ? lazy(() => import('./dev/DebugPanel'))
    : null;

/** Racine : redirige selon la détection de l'appareil, ou propose le choix quand rien ne permet de trancher. */
function Launcher() {
  const { pathname, search } = useLocation();
  const { device, reason } = detectDevice(readDeviceSignals(pathname, search, null));
  if (reason !== 'default')
    return <Navigate to={device === 'kiosk' ? `/kiosk${search}` : `/m${search}`} replace />;
  return (
    <div className="launcher">
      <h1 className="k-logo">
        <Logo />
        PastaLaVista
      </h1>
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
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Launcher />} />
              <Route path="/kiosk/*" element={<KioskRoutes />} />
              <Route path="/m/*" element={<PhoneRoutes />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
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
