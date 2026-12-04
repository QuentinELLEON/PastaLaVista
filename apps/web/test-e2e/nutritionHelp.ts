import { fireEvent, screen, within } from '@testing-library/react';

export const NUTRITION_SWITCH = 'Afficher kcal et protéines';

/**
 * Sans profil concerné, l'interrupteur kcal n'est plus en tête des écrans (L32) : le client le
 * trouve dans l'aide « ? ». Ce choix explicite garde ensuite l'interrupteur en tête.
 */
export async function turnNutritionOnFromHelp() {
  fireEvent.click(await screen.findByRole('button', { name: 'Aide' }));
  const dialog = screen.queryByRole('dialog');
  const scope = dialog ? within(dialog) : screen;
  fireEvent.click(scope.getByRole('switch', { name: NUTRITION_SWITCH }));
  // Borne : la boîte d'aide se ferme ; smartphone : le bouton « ? » replie l'aide
  if (dialog) fireEvent.click(within(dialog).getByRole('button', { name: 'Non merci' }));
  else fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
}
