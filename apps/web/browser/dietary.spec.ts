import { test, expect } from '@playwright/test';
import { capture } from './capture';

for (const [device, width, height] of [
  ['kiosk', 810, 1440],
  ['m', 390, 844],
] as const) {
  test(
    'Allergènes, quatre gestes de fermeture et conservation des choix – ' + device,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.goto('/' + device + '/menu');
      const entry = page.getByRole('button', { name: /Allergènes et régimes/ });
      const panel = page.getByRole('dialog', { name: 'Allergènes et régimes' });
      await expect(entry).toBeInViewport();
      await entry.click();
      const milk = page.getByRole('checkbox', { name: 'Lait' });
      const vegan = page.getByRole('checkbox', { name: 'Végétalien' });
      const close = panel.getByRole('button', { name: 'Fermer' });
      const done = panel.getByRole('button', { name: /Terminé/ });
      await expect(close).toBeFocused();
      await expect(panel.getByRole('checkbox')).toHaveCount(18);
      await expect(panel.locator('.diet-picker__notice')).toBeInViewport({ ratio: 1 });
      await capture(page, info, device + '-opened');
      await milk.check();
      await capture(page, info, device + '-allergens');
      await vegan.check();
      await expect(close).toBeInViewport({ ratio: 1 });
      await expect(done).toBeInViewport({ ratio: 1 });
      await capture(page, info, device + '-diets');
      await close.click();
      await expect(panel).toBeHidden();
      await expect(entry).toBeFocused();
      await expect(entry).toContainText('Lait');
      await expect(entry.locator('b')).toHaveText('2');
      await capture(page, info, device + '-active');
      for (const action of ['done', 'escape', 'history']) {
        await entry.click();
        await expect(milk).toBeChecked();
        await expect(vegan).toBeChecked();
        if (action === 'done') await done.click();
        else if (action === 'escape') await page.keyboard.press('Escape');
        else await page.goBack();
        await expect(panel).toBeHidden();
        await expect(entry).toBeFocused();
        await expect(page).toHaveURL(new RegExp('/' + device + '/menu$'));
      }
      await entry.click();
      await panel.getByRole('button', { name: 'Effacer les filtres' }).click();
      await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(0);
      await done.click();
      await expect(entry.locator('b')).toHaveCount(0);
    },
  );

  test('Conserver la position et la composition – ' + device, async ({ page }) => {
    await page.setViewportSize({
      width: device === 'kiosk' ? 768 : 320,
      height: device === 'kiosk' ? 1024 : 568,
    });
    await page.goto('/' + device + '/compose');
    const entry = page.locator('.diet-access button');
    await page
      .getByRole('button', { name: /^Penne/ })
      .first()
      .click();
    const area = page.locator('main');
    const scroll = await area.evaluate((node) => {
      node.scrollTop = 150;
      return node.scrollTop;
    });
    await entry.click();
    await page.locator('.diet-picker input').last().check();
    await page.keyboard.press('Escape');
    await expect(entry).toBeFocused();
    expect(await area.evaluate((node) => node.scrollTop)).toBe(scroll);
    await expect(page.locator('main [aria-pressed=true]').first()).toContainText('Penne');
  });
}

test('Petit téléphone, texte agrandi et contraste renforcé', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/m/chat');
  const input = page.locator('#chat-message');
  await input.fill('mode sombre et texte plus grand et plus de contraste');
  await input.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-text-scale', 'large');
  await page.locator('.diet-access button').click();
  await page.locator('.diet-picker input').last().check();
  await expect(page.locator('.diet-close')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.diet-picker .btn')).toBeInViewport({ ratio: 1 });
  await capture(page, info, 'small-allergens');
  await page.keyboard.press('Escape');
  await expect(input).toBeVisible();
});

test('Mode guidé demandé via le chat, panneau plein écran', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/m/chat');
  const input = page.locator('#chat-message');
  await input.fill('Guidez-moi');
  await input.press('Enter');
  await expect(page.locator('.phone')).toHaveAttribute('data-journey', 'guided');
  await page.locator('.diet-access button').click();
  await expect(page.locator('.diet-picker .pino--guide')).toBeVisible();
  await expect(page.locator('.diet-picker')).toHaveCSS('height', '844px');
  await capture(page, info, 'guided-allergens');
  await page.getByRole('button', { name: 'Terminé' }).click();
  await expect(input).toBeVisible();
});

test('Borne russe, choix multiples et retour à la carte', async ({ page }, info) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/kiosk');
  await page.locator('.k-flags [lang=ru]').click();
  await page.locator('.k-choice').first().click();
  await page.locator('main .btn--primary').click();
  await expect(page).toHaveURL(/kiosk\/menu$/);
  await page.locator('.diet-access button').click();
  const panel = page.locator('.diet-picker');
  await expect(panel).toContainText('Аллергены и диеты');
  await panel.getByRole('checkbox').first().check();
  await panel.getByRole('checkbox').last().check();
  await capture(page, info, 'ru-allergens');
  await page.goBack();
  await expect(page.locator('.diet-access b')).toHaveText('2');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('.k-rail')).toBeVisible();
});
