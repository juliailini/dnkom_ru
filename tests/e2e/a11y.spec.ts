import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fillAllMode } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('доступность: первый экран и оценка', async ({ page }) => {
  await page.goto('/');
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
});

test('доступность: экран результата и диалог заявки', async ({ page, isMobile }) => {
  test.skip(isMobile, 'достаточно одного прогона');
  await page.goto('/');
  await fillAllMode(page);
  await page.getByRole('button', { name: 'Получить мой план на 2027 год' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ваш план на 2027 год' })).toBeVisible();
  await page.locator('.checkup').first().getByRole('button', { name: 'Подробнее' }).click();
  let r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  await page.locator('.plan-bar .btn').click();
  r = await new AxeBuilder({ page }).withTags(TAGS).include('dialog').analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
});

test('производительность: CLS и LCP первого экрана', async ({ page }) => {
  await page.goto('/');
  const metrics = await page.evaluate(
    () =>
      new Promise<{ lcp: number; cls: number }>((resolve) => {
        let lcp = 0;
        let cls = 0;
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) lcp = e.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
            if (!e.hadRecentInput) cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve({ lcp, cls }), 1500);
      }),
  );
  console.log(`LCP ${Math.round(metrics.lcp)} ms, CLS ${metrics.cls.toFixed(3)}`);
  expect(metrics.lcp).toBeLessThan(2500);
  expect(metrics.cls).toBeLessThan(0.1);
});
