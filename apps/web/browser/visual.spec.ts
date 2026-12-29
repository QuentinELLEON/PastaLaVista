import { test, expect } from '@playwright/test';

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  [810, 1440],
  [1080, 1920],
] as const) {
  for (const path of width >= 768
    ? ['kiosk', 'kiosk/menu', 'kiosk/compose']
    : ['m', 'm/menu', 'm/compose']) {
    test(path + ' ' + width, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.goto('/' + path);
      await expect(page.locator('main')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: info.outputPath('screen.png'),
        animations: 'disabled',
        mask: [page.locator('.k-login svg')],
        maskColor: '#eee4d2',
      });
      if (process.env.PLV_COMPARE === '1') {
        await expect(page).toHaveScreenshot(path.replace('/', '-') + '-' + width + '.png', {
          animations: 'disabled',
          mask: [page.locator('.k-login svg')],
          maskColor: '#eee4d2',
          maxDiffPixelRatio: 0.001,
        });
      }
      const overflow = await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const minimum = width >= 768 ? 72 : 44;
      const small = await page.locator('button:visible,summary:visible').evaluateAll(
        (buttons, min) =>
          buttons.flatMap((btn) => {
            const { width: w, height: h } = btn.getBoundingClientRect();
            return Math.min(w, h) < min - 0.1 ? [btn.className + ' ' + w + '×' + h] : [];
          }),
        minimum,
      );
      expect(small).toEqual([]);
      const clipped = await page
        .locator('header,.k-dock,.p-bar,button:visible')
        .evaluateAll((els) =>
          els.filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.className),
        );
      expect(clipped).toEqual([]);
    });
  }
}
