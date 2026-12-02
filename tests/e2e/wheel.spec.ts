import { expect, test } from '@playwright/test';
import { collectErrors, fillAllMode, fillStepMode, noHorizontalScroll, ORDER, setRange } from './helpers';

const WISH = 'Пробежать первый полумарафон';

async function completeFlow(page: import('@playwright/test').Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole('button', { name: 'Заполнить колесо года' }).click();
    await fillStepMode(page);
  } else {
    await fillAllMode(page);
  }
  await page.getByLabel('Какое главное желание вы хотите осуществить в 2027 году?').fill(WISH);
  await page.getByRole('button', { name: 'Получить мой план на 2027 год' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ваш план на 2027 год' })).toBeVisible();
}

test('основной сценарий: оценки → ранжированный план → удаление повторов → заявка', async ({ page, isMobile }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await completeFlow(page, isMobile);

  // Ранжирование из ТЗ (7.6): Личностный рост, Деньги и карьера, Здоровье, Отдых, Отношения
  const titles = page.locator('.checkup__title');
  await expect(titles).toHaveText([
    'Чекап «Ясная голова»',
    'Чекап «Энергия для больших целей»',
    'Чекап «Перезагрузка»',
    'Чекап «Навстречу приключениям»',
    'Чекап «Здоровье вдвоём»',
  ]);
  await expect(page.locator('.checkup').first()).toContainText('Главный фокус года');
  await expect(page.locator('.dedupe-note')).toContainText('Весь план: 19 исследований вместо 23');
  await expect(page.locator('.unchanged')).toContainText('Эмоциональное благополучие');
  await expect(page.locator('.unchanged')).toContainText('Сон и восстановление');
  await expect(page.locator('.wish-quote')).toContainText(WISH);

  // Выбор двух чекапов: 5 + 7 исследований, общий — ОАК → 11 уникальных
  const cards = page.locator('.checkup');
  await cards.nth(0).getByRole('button', { name: /В заявку/ }).click();
  await cards.nth(2).getByRole('button', { name: /В заявку/ }).click();
  await expect(page.locator('.plan-bar')).toContainText('11 исследований');
  await expect(page.locator('.plan-bar')).toContainText('без 1 повторов');

  // Удаление чекапа пересчитывает список
  await cards.nth(0).getByRole('button', { name: /В заявке/ }).click();
  await expect(page.locator('.plan-bar')).toContainText('7 исследований');

  // Подробности
  await cards.nth(0).getByRole('button', { name: 'Подробнее' }).click();
  await expect(cards.nth(0).getByRole('heading', { name: 'Ограничения' })).toBeVisible();
  await expect(cards.nth(0).getByRole('link', { name: /В12/ })).toHaveAttribute('href', /dnkom\.ru/);

  // Заявка в демо-режиме
  await page.locator('.plan-bar .btn').click();
  const dialog = page.getByRole('dialog', { name: 'Заявка на исследования' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Демонстрационный режим');
  await dialog.getByLabel('Телефон').fill('+7 900 123-45-67');
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: 'Отправить заявку' }).click();
  await expect(dialog).toContainText(/Заявка DEMO-\w+ принята/);

  await noHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test('весь план в заявку: один анализ вместо повторов и взятие крови один раз', async ({ page, isMobile }) => {
  await page.goto('/');
  await completeFlow(page, isMobile);
  await page.locator('.plan-summary').getByRole('button', { name: 'Весь план в заявку' }).click();
  const dialog = page.getByRole('dialog', { name: 'Заявка на исследования' });
  await expect(dialog).toContainText('19 исследований вместо 23');
  await expect(dialog.locator('.order__fee')).toHaveCount(1);
  // anti-HBs без подтверждённой цены — сумма помечена как неполная
  await expect(dialog).toContainText('Итого без позиций с ценой по запросу');
  await expect(dialog).not.toContainText(/скидк/i);
});

test('аналитика не получает оценки, желание и состав плана', async ({ page, isMobile }) => {
  await page.goto('/');
  await completeFlow(page, isMobile);
  await page.locator('.checkup').nth(0).getByRole('button', { name: /В заявку/ }).click();
  const events = await page.evaluate(() => window.__wheelEvents ?? []);
  const names = events.map((e) => e.event);
  for (const n of ['wheel_start', 'wheel_sphere_complete', 'wheel_complete', 'wheel_result_view', 'wheel_checkup_add']) {
    expect(names).toContain(n);
  }
  const payload = JSON.stringify(events);
  expect(payload).not.toContain('полумарафон');
  expect(payload).not.toMatch(/clear-mind|reboot|together|energy|ферритин/i);
  expect(payload).not.toMatch(/"(current|target)Score"/);
  const dl = await page.evaluate(() => JSON.stringify(window.dataLayer ?? []));
  expect(dl).not.toContain('полумарафон');
});

test('после перезагрузки страницы результат сохраняется в рамках сессии', async ({ page, isMobile }) => {
  await page.goto('/');
  await completeFlow(page, isMobile);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Ваш план на 2027 год' })).toBeVisible();
  await expect(page.locator('.checkup')).toHaveCount(5);
});

test('изменение оценок после результата пересобирает план', async ({ page, isMobile }) => {
  await page.goto('/');
  await completeFlow(page, isMobile);
  await page.getByRole('button', { name: 'Изменить оценки' }).click();
  if (isMobile) {
    // первая сфера — «Здоровье и тело»: убираем рост
    const inputs = page.locator('.wizard input[type="range"]');
    await setRange(inputs.nth(1), 6);
    for (let i = 0; i < 7; i++) await page.locator('.wizard__nav .btn--primary').click();
  } else {
    await setRange(page.locator('.score-row[data-sphere="health"] input[type="range"]').nth(1), 6);
  }
  await page.getByRole('button', { name: 'Получить мой план на 2027 год' }).click();
  await expect(page.locator('.checkup')).toHaveCount(4);
  await expect(page.locator('.unchanged')).toContainText('Здоровье и тело');
});

test('нет роста ни в одной сфере — без навязывания исследований', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) {
    await page.getByRole('button', { name: 'Заполнить колесо года' }).click();
    for (let i = 0; i < 7; i++) await page.locator('.wizard__nav .btn--primary').click();
  } else {
    await page.getByRole('button', { name: 'Оставить эти оценки' }).click();
  }
  await page.getByRole('button', { name: 'Получить мой план на 2027 год' }).click();
  await expect(page.getByRole('heading', { name: 'Сохраните то, что уже получилось' })).toBeVisible();
  await expect(page.locator('.checkup')).toHaveCount(0);
  await expect(page.locator('.plan-bar')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'каталог исследований ДНКОМ' })).toBeVisible();
});

test('без подтверждения оценок план не формируется (режим всех сфер)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'на телефоне сферы подтверждаются кнопкой «Дальше»');
  await page.goto('/');
  const submit = page.getByRole('button', { name: 'Получить мой план на 2027 год' });
  await expect(submit).toHaveAttribute('aria-disabled', 'true');
  await submit.click({ force: true });
  await expect(page.getByRole('button', { name: 'Оставить эти оценки' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Ваш план на 2027 год' })).toHaveCount(0);
  await expect(page.getByText('Подтверждено 0 из 7')).toBeVisible();
});

test('ошибка передачи в корзину показывает понятный выход', async ({ page, isMobile }) => {
  await page.goto('/?cart=fail');
  await completeFlow(page, isMobile);
  await page.locator('.plan-bar .btn').click();
  const dialog = page.getByRole('dialog', { name: 'Заявка на исследования' });
  await dialog.getByRole('button', { name: 'Перейти в корзину ДНКОМ' }).click();
  await expect(dialog).toContainText('Не удалось передать исследования в корзину');
  await expect(dialog.getByRole('button', { name: 'Повторить' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Скопировать коды исследований' })).toBeVisible();
});

test('карточка для соцсетей: превью и согласие на показ желания', async ({ page, isMobile }) => {
  await page.goto('/');
  await completeFlow(page, isMobile);
  await page.getByRole('button', { name: 'Поделиться результатом' }).click();
  const dialog = page.getByRole('dialog', { name: 'Поделиться результатом' });
  await expect(dialog.getByRole('img', { name: /Предпросмотр карточки/ })).toBeVisible();
  await expect(dialog.getByLabel('Показать моё желание на карточке')).not.toBeChecked();
  await dialog.getByLabel('Stories 1080×1920').check();
  const img = dialog.getByRole('img', { name: /Предпросмотр/ });
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]), { timeout: 15000 })
    .toEqual([1080, 1920]);
});

test('UTM-метки сохраняются между этапами', async ({ page }) => {
  await page.goto('/?utm_source=dnkom.ru&utm_medium=banner&utm_campaign=newyear2027');
  await page.goto('/');
  const utm = await page.evaluate(() => sessionStorage.getItem('dnkom-wheel-2027:utm'));
  expect(JSON.parse(utm!)).toMatchObject({ utm_source: 'dnkom.ru', utm_medium: 'banner' });
});

test('промобаннер ведёт на спецпроект с UTM', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/banner.html');
  const cta = page.getByRole('link', { name: 'Заполнить колесо года' }).first();
  await expect(cta).toHaveAttribute('href', /utm_medium=banner/);
  await expect(page.getByText('Имеются противопоказания. Необходима консультация специалиста.').first()).toBeVisible();
  await noHorizontalScroll(page);
  expect(errors).toEqual([]);
});

for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  test(`нет горизонтального скролла на ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'ширины проверяются в десктопном проекте');
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await noHorizontalScroll(page);
    void ORDER;
  });
}
