/**
 * Генерация изображения для предпросмотра ссылки (Open Graph, 1200×630) из промобаннера.
 * Запуск: npm run build && npm run preview (в другом окне) && node scripts/generate-og.cjs
 */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto('http://localhost:4173/banner.html', { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: `
      body { margin: 0; }
      .banner-demo { padding: 0; min-height: 0; background: #fff; }
      .banner-demo .container { padding: 0; max-width: none; }
      .banner-demo__title, .banner-demo__lead, .banner-demo__label, .banner-demo__frame--mobile { display: none; }
      .promo--desktop { width: 1200px; height: 630px; border-radius: 0; border: 0; display: flex; flex-direction: column; }
      .promo--desktop .promo__body { flex: 1; padding: 56px 64px; }
      .promo--desktop .promo__title { font-size: 56px; }
      .promo--desktop .promo__warning { padding: 18px 64px; font-size: 22px; }
    `,
  });
  await page.waitForTimeout(900);
  await page.locator('.promo--desktop').screenshot({ path: 'public/og-image.png' });
  await browser.close();
  console.log('public/og-image.png');
})();
