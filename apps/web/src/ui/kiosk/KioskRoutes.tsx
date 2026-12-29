import { Navigate, Route, Routes } from 'react-router-dom';
import { CatalogGate } from '../shared/CatalogGate';
import { useEffect } from 'react';
import { useSession } from '../../state/SessionProvider';
import { authApi } from '../../services/api';
import { HelpTutorialProvider } from './help/HelpTutorialProvider';
import { ComposeScreen } from './screens/ComposeScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ConceptScreen, LanguageScreen } from './screens/LanguageScreens';
import { MenuScreen } from './screens/MenuScreen';
import { PayScreen } from './screens/PayScreen';
import { DoneScreen, RetrieveScreen } from './screens/RetrieveAndDoneScreens';

export default function KioskRoutes() {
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
      <CatalogGate>
        <Routes>
          <Route index element={<HomeScreen />} />
          <Route path="favorites" element={<FavoritesScreen />} />
          <Route path="language" element={<LanguageScreen />} />
          <Route path="concept" element={<ConceptScreen />} />
          <Route path="menu" element={<MenuScreen />} />
          <Route path="compose" element={<ComposeScreen />} />
          <Route path="pay" element={<PayScreen />} />
          <Route path="retrieve" element={<RetrieveScreen />} />
          <Route path="done" element={<DoneScreen />} />
          <Route path="*" element={<Navigate to="/kiosk" replace />} />
        </Routes>
      </CatalogGate>
    </HelpTutorialProvider>
  );
}
