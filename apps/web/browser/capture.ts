import { expect, type Page, type TestInfo } from '@playwright/test';

export async function capture(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  const mask = page.locator(
    '.qr, .p-code, .banner-success p, .k-order-number, .ticket-expiry, .order-code__input',
  );
  const options = { animations: 'disabled' as const, mask: [mask], maskColor: '#eee4d2' };
  await page.screenshot({ ...options, path: info.outputPath(name + '.png') });
  if (process.env.PLV_COMPARE === '1')
    await expect(page).toHaveScreenshot(name + '.png', { ...options, maxDiffPixelRatio: 0.001 });
  const issues = await page.evaluate(() => {
    const min = document.querySelector('.kiosk') ? 72 : 44;
    return Array.from(
      document.querySelectorAll('main,header,.k-dock,.p-bar,button,summary,[role=dialog]'),
    ).flatMap((el) => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height || getComputedStyle(el).visibility === 'hidden') return [];
      if (el.scrollWidth > el.clientWidth + 2) return [el.className + ' déborde'];
      if (el.matches('button,summary') && Math.min(width, height) < min - 0.1)
        return [el.className + ' ' + width + '×' + height];
      return [];
    });
  });
  expect.soft(issues).toEqual([]);
}
