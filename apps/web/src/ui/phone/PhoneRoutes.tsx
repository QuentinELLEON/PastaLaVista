import { useLayoutEffect } from 'react';
import { useSession } from '../../state/SessionProvider';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CatalogGate } from '../shared/CatalogGate';
import { PhoneCompose, PhoneRecap } from './screens/ComposeAndRecap';
import { PhoneHome, PhoneMenu } from './screens/HomeAndMenu';
import { PhoneFavorites } from './screens/PhoneFavorites';
import { PhoneChat, PhoneLogin, PhoneTicket } from './screens/TicketChatLogin';

export default function PhoneRoutes() {
  const { pathname } = useLocation();
  const { state, dispatch } = useSession();
  // Une sortie par le logo ou l'historique laisse la ligne initiale intacte.
  useLayoutEffect(() => {
    if (pathname !== '/m/compose' && state.editingLineId !== null) dispatch({ type: 'resetPlate' });
  }, [pathname, state.editingLineId, dispatch]);
  return (
    <CatalogGate>
      <Routes>
        <Route index element={<PhoneHome />} />
        <Route path="login" element={<PhoneLogin />} />
        <Route path="menu" element={<PhoneMenu />} />
        <Route path="compose" element={<PhoneCompose />} />
        <Route path="recap" element={<PhoneRecap />} />
        <Route path="favorites" element={<PhoneFavorites />} />
        <Route path="ticket" element={<PhoneTicket />} />
        <Route path="chat" element={<PhoneChat />} />
        <Route path="*" element={<Navigate to="/m" replace />} />
      </Routes>
    </CatalogGate>
  );
}
