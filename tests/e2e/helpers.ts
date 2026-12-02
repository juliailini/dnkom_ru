import { expect, type Locator, type Page } from '@playwright/test';

export const EXAMPLE: Record<string, [number, number]> = {
  health: [6, 9],
  career: [5, 9],
  relationships: [7, 8],
  emotions: [5, 5],
  growth: [3, 7],
  travel: [3, 5],
  sleep: [7, 6],
};
export const ORDER = ['health', 'career', 'relationships', 'emotions', 'growth', 'travel', 'sleep'];

export async function setRange(input: Locator, value: number) {
  await input.focus();
  await input.press('Home');
  for (let i = 0; i < value; i++) await input.press('ArrowRight');
  await expect(input).toHaveValue(String(value));
}

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export async function fillAllMode(page: Page, values = EXAMPLE) {
  for (const id of ORDER) {
    const inputs = page.locator(`.score-row[data-sphere="${id}"] input[type="range"]`);
    await setRange(inputs.nth(0), values[id][0]);
    await setRange(inputs.nth(1), values[id][1]);
  }
}

export async function fillStepMode(page: Page, values = EXAMPLE) {
  for (const [i, id] of ORDER.entries()) {
    await expect(page.getByText(`Сфера ${i + 1} из 7`)).toBeVisible();
    const inputs = page.locator('.wizard input[type="range"]');
    await setRange(inputs.nth(0), values[id][0]);
    await setRange(inputs.nth(1), values[id][1]);
    await page.locator('.wizard__nav .btn--primary').click();
  }
}

export async function noHorizontalScroll(page: Page) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw).toBeLessThanOrEqual(iw);
}
