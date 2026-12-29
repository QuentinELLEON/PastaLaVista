import { capture } from './capture';
import { test, expect } from '@playwright/test';

test('Composer sur téléphone, reprendre le ticket et payer sur borne', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/m/menu');
  await page.locator('.penne-panel').click();
  const next = page.locator('.p-bar .btn--primary');
  await expect(next).toBeDisabled();
  await page
    .getByRole('button', { name: /^Penne/ })
    .first()
    .click();
  await expect(page.locator('.option-row--selected')).toContainText('Penne');
  await capture(page, info, 'penne');
  await next.click();
  await page.locator('.option-row__select').first().click();
  await next.click();
  await page.locator('.qty__btn').nth(1).click();
  await next.click();
  await next.click();
  await expect(page).toHaveURL(/recap/);
  await capture(page, info, 'recap');
  await page.locator('.p-bar .btn--primary').click();
  await expect(page.locator('.p-ticket svg')).toBeVisible();
  await capture(page, info, 'qr-order');
  const code = await page.locator('.p-code').innerText();
  expect(code).toMatch(/^PL-[0-9]{4}$/);
  const kiosk = await browser.newPage({ viewport: { width: 810, height: 1440 } });
  try {
    await kiosk.goto('/kiosk/retrieve');
    await kiosk.locator('.order-code__input').waitFor();
    await capture(kiosk, info, 'retrieve');
    await kiosk.locator('.order-code__input').fill('12');
    await kiosk.locator('.order-code button').click();
    await expect(kiosk.locator('.order-code__error')).toBeVisible();
    await capture(kiosk, info, 'invalid-code');
    await kiosk.locator('.order-code__input').fill(code);
    await kiosk.locator('.order-code button').click();
    await expect(kiosk.locator('.receipt')).toContainText('Penne');
    await capture(kiosk, info, 'ticket');
    const terminal = kiosk.locator('.k-terminal');
    await kiosk.getByRole('button', { name: 'Paiement mobile' }).click();
    await expect(terminal).toContainText('téléphone');
    await kiosk.getByRole('button', { name: 'Espèces au comptoir' }).click();
    await expect(terminal).toContainText('espèces');
    await kiosk.locator('.k-pay').first().click();
    await expect(terminal).toContainText('votre carte');
    await kiosk.locator('.k-dock .btn--primary').click();
    await expect(kiosk.locator('.k-order-number')).toBeVisible();
    await expect(kiosk.locator('.pino--done')).toBeVisible();
    await expect(kiosk.locator('.k-terminal--active')).toHaveCount(0);
    await capture(kiosk, info, 'done');
  } finally {
    await kiosk.close();
  }
});

test('Préférences de session, aide et retour à la carte', async ({ page }, info) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/kiosk');
  await page.locator('.visual-settings summary').click();
  await page.getByLabel('Afficher Pino').waitFor();
  await page.locator('.k-login .qr').waitFor();
  await capture(page, info, 'settings');
  await page.getByLabel('Afficher Pino').uncheck();
  await page.getByLabel('Animations').uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('.visual-settings summary')).toBeFocused();
  await expect(page.locator('.pino')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sur place' }).click();
  await expect(page.locator('.kiosk')).toHaveAttribute('data-motion', 'false');
  await page.locator('.tile').first().click();
  await expect(page.locator('.k-dock')).toContainText('1 article');
  await page.locator('.k-dock .btn--danger').click();
  await expect(page.locator('.pino--welcome')).toBeVisible();
  await page.getByRole('button', { name: 'Aide', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, info, 'help');
});

test('Russe et contraste renforcé sur la borne', async ({ page }, info) => {
  await page.setViewportSize({ width: 810, height: 1440 });
  await page.goto('/kiosk');
  await page.locator('.k-flags [lang=ru]').click();
  await page.locator('.k-tools button[aria-pressed]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('.pino')).toBeHidden();
  await page.screenshot({
    path: info.outputPath('ru.png'),
    animations: 'disabled',
    mask: [page.locator('.k-login svg')],
  });
});

test('Réglages du chat sur petit écran et navigation à fort contraste', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/m/chat');
  const field = page.locator('#chat-message');
  await field.waitFor();
  await capture(page, info, 'chat');
  await field.fill('mode sombre et texte plus grand et plus de contraste');
  await field.press('Enter');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-text-scale', 'large');
  await expect(html).toHaveAttribute('data-contrast', 'high');
  await page.locator('.p-chatbar [data-signal=back]').click();
  await page.getByRole('button', { name: 'Voir le menu' }).click();
  await expect(page.locator('.p-list')).toBeVisible();
  await expect(page.locator('.p-bar')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('large.png'), animations: 'disabled' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Anglais, navigation spaghetti et conservation de la sélection', async ({ page }, info) => {
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.goto('/kiosk');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('.k-choice').first().click();
  await expect(page).toHaveURL(/kiosk\/concept/);
  await capture(page, info, 'concept');
  await page.locator('main .btn--primary').click();
  await expect(page).toHaveURL(/kiosk\/menu/);
  await page.locator('.penne-panel').click();
  await page.locator('[data-compose-step=pasta] button').first().click();
  await page.locator('.k-dock__cta').click();
  await expect(page.locator('[data-compose-step=sauce]')).toBeVisible();
  await page.locator('[data-sense-back=rail]').first().click();
  await expect(page.locator('[data-compose-step=pasta] button').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Allergènes et mode protéines avec aide sur téléphone', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/m/menu');
  await page.locator('.diet-access button').click();
  const first = page.locator('.diet-picker input').first();
  await first.check();
  await expect(first).toBeChecked();
  await capture(page, info, 'filters');
  await page.getByRole('button', { name: /Terminé/ }).click();
  await page.locator('.p-top button.p-badge').click();
  await page.getByRole('button', { name: 'Mode protéines' }).click();
  await expect(page.locator('.nutrition').first()).toContainText('protéines');
  await capture(page, info, 'protein');
  await page.locator('.p-top button.p-badge').click();
  await expect(page.locator('.diet-access button')).toContainText('Gluten');
});

test('Téléphone en russe et réglages sans animation', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/m');
  await page.getByRole('button', { name: 'Русский' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.locator('.visual-settings summary').click();
  await page.locator('.visual-settings input').last().uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('.phone')).toHaveAttribute('data-motion', 'false');
  await capture(page, info, 'phone-ru');
});

test('Modifier une ligne sans doublon après rechargement puis annuler une seconde modification', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/m/menu');
  await page.locator('.p-add').first().click();
  await page.locator('.p-bar .btn--primary').click();
  const edit = page.locator('.receipt-edit');
  await edit.click();
  await page.getByRole('button', { name: /^Spaghetti/ }).click();
  await page.reload();
  await expect(page.locator('.option-row--selected')).toContainText('Spaghetti');
  const next = page.locator('.p-bar .btn--primary');
  await next.click();
  await page.locator('.option-row__select').first().click();
  await next.click();
  await next.click();
  await next.click();
  await expect(page.locator('.receipt .p-row')).toHaveCount(1);
  await expect(page.locator('.receipt')).toContainText('Spaghetti');
  await edit.click();
  await page
    .getByRole('button', { name: /^Penne/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Annuler les modifications' }).click();
  await expect(page.locator('.receipt')).toContainText('Spaghetti');
  await expect(edit).toBeVisible();
  await edit.click();
  await expect(page.getByRole('button', { name: 'Annuler les modifications' })).toBeVisible();
  await page.goBack();
  await expect(edit).toBeVisible();
  await edit.click();
  await page.goBack();
  await expect(edit).toBeVisible();
});
