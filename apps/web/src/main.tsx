import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './ui/kiosk/camera-presence.css';
import './ui/kiosk/duo-offer.css';
import './ui/kiosk/kiosk.css';
import './ui/kiosk/kiosk-screens.css';
import './ui/kiosk/help/help.css';
import './ui/phone/phone.css';
import './ui/shared/dietary.css';
import './ui/shared/suggestions.css';
import './ui/shared/targeted-help.css';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import './ui/chat.css';
import './ui/masthead.css';
import './ui/culinary.css';
import './ui/recipe.css';
import './ui/service.css';
import './ui/shared/details.css';
import './ui/finishes.css';
import './ui/shared/dietaryPicker.css';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
