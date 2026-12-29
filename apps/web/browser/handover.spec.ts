import { test, expect, type Page } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import { capture } from './capture';

// Compare la matrice affichée à celle de l'URL attendue sans journaliser le jeton.
async function checkQr(page: Page, value: string) {
  const reference = renderToStaticMarkup(
    createElement(QRCodeSVG, { value, level: 'M', marginSize: 4 }),
  );
  const path = Array.from(reference.matchAll(/ d="([^"]+)"/g)).at(-1)?.[1];
  expect(Boolean(path)).toBe(true);
  const actual = await page.locator('.qr svg path').last().getAttribute('d');
  expect(actual === path).toBe(true);
}

test('Connexion par QR puis historique et favoris sur les deux appareils', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 810, height: 1440 });
  const created = page.waitForResponse(
    (r) => r.url().endsWith('/kiosk-login/sessions') && r.request().method() === 'POST',
  );
  await page.goto('/kiosk');
  const response = await created;
  const { session } = await response.json();
  const { kioskId } = response.request().postDataJSON();
  const url =
    new URL('/m/login', page.url()).href +
    '?kiosk=' +
    encodeURIComponent(kioskId) +
    '&session=' +
    encodeURIComponent(session.id);
  await checkQr(page, url);
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await phone.goto(url);
    const login = phone.getByRole('button', { name: /Se connecter comme Jérémy/ });
    await login.waitFor();
    await capture(phone, info, 'login');
    await login.click();
    await expect(page.locator('.tool-btn--ok')).toBeVisible();
    await page.getByRole('button', { name: 'Mes favoris' }).click();
    const tabs = page.getByRole('tab');
    await tabs.last().click();
    await page.locator('.k-favorite').first().waitFor();
    await capture(page, info, 'kiosk-history');
    await tabs.last().press('ArrowLeft');
    await expect(tabs.nth((await tabs.count()) - 2)).toBeFocused();
    await phone.locator('.p-bar .btn').click();
    await phone.getByRole('button', { name: 'Mes favoris' }).click();
    await phone.locator('#phone-favorites-history').click();
    await phone.locator('.favorite-line').first().waitFor();
    await capture(phone, info, 'phone-history');
    await phone.locator('#phone-favorites-history').press('ArrowLeft');
    await expect(phone.getByRole('tab').first()).toBeFocused();
  } finally {
    await phone.close();
  }
});

test('Modification des quantités et reprise par URL du QR de commande', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/m/menu');
  await page.locator('.p-add').first().click();
  await page.locator('.p-add').nth(1).click();
  await page.locator('.p-bar .btn--primary').click();
  await expect(page.locator('.receipt .p-row')).toHaveCount(2);
  await page.locator('.qty__btn').first().click();
  await expect(page.locator('.receipt .p-row')).toHaveCount(1);
  await page.locator('.qty__btn').last().click();
  await expect(page.locator('.qty__value')).toHaveText('2');
  await capture(page, info, 'small-cart');
  const created = page.waitForResponse(
    (r) => r.url().endsWith('/order-drafts') && r.request().method() === 'POST',
  );
  await page.locator('.p-bar .btn--primary').click();
  const { token } = await (await created).json();
  const url = new URL('/kiosk', page.url()).href + '?token=' + encodeURIComponent(token);
  await checkQr(page, url);
  const kiosk = await browser.newPage({ viewport: { width: 768, height: 1024 } });
  try {
    await kiosk.goto(url);
    await expect(kiosk.locator('.receipt .qty__value')).toHaveText('2');
    await expect(kiosk).toHaveURL(/kiosk\/pay$/);
    await capture(kiosk, info, 'checkout');
  } finally {
    await kiosk.close();
  }
});
test('Sélecteur de langue au clavier', async ({ page }, info) => {
  await page.setViewportSize({ width: 810, height: 1440 });
  await page.goto('/kiosk/menu');
  await page.locator('.k-tools .tool-btn').first().press('Enter');
  const languages = page.locator('.k-language__choice');
  await languages.first().waitFor();
  await capture(page, info, 'languages');
  await languages.nth(1).press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
