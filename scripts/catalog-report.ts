/**
 * Генерирует docs/checkups-table.md из конфигурации каталога — таблица всегда совпадает с кодом.
 * Запуск: npm run docs:catalog
 */
import { writeFileSync } from 'node:fs';
import { CHECKUPS, CHECKUP_BY_ID, COLLECTION_FEES, RESEARCH_BY_ID, RESEARCHES, SPHERES } from '../src/config/catalog';
import { PRICE_REGION_LABEL, PRICE_SNAPSHOT_DATE } from '../src/config/researches';
import { dedupeResearches } from '../src/domain/dedupe';
import { calculatePrice } from '../src/domain/pricing';

const rub = (n: number | null) => (n === null ? '**нет данных**' : `${n.toLocaleString('ru-RU')} ₽`);
const status = { 'verified-snippet': 'подтверждено', secondary: 'требует сверки', missing: 'не найдено' } as const;
const bio = { 'venous-blood': 'венозная кровь', urine: 'моча' } as const;

const lines: string[] = [];
lines.push('# Таблица лабораторных комплексов');
lines.push('');
lines.push('> Файл сгенерирован командой `npm run docs:catalog` из `src/config/*.ts`. Не редактируйте вручную.');
lines.push('');
lines.push(`Регион цен: **${PRICE_REGION_LABEL}**. Дата сбора данных: **${PRICE_SNAPSHOT_DATE}** (индексированные страницы dnkom.ru и прайс-лист results.dnkom.ru/pricelist/moskva).`);
lines.push('Цены базовые (срок 1 день), без акций и срочного выполнения. Все составы — **проект для согласования медицинским департаментом ДНКОМ**.');
lines.push('');
lines.push('## Сводка по чекапам');
lines.push('');
lines.push('| № | Сфера | Чекап | Исследований | Сумма исследований | Без цены |');
lines.push('|---|---|---|---:|---:|---|');
for (const s of SPHERES) {
  const c = CHECKUP_BY_ID.get(s.checkupId)!;
  const items = c.researchIds.map((id) => RESEARCH_BY_ID.get(id)!);
  const sum = items.reduce((a, r) => a + (r.price ?? 0), 0);
  const missing = items.filter((r) => r.price === null).map((r) => r.shortName).join(', ') || '—';
  lines.push(`| ${s.defaultOrder} | ${s.name} | «${c.name}» | ${items.length} | ${rub(sum)} | ${missing} |`);
}
const all = dedupeResearches(CHECKUPS.map((c) => c.id), CHECKUP_BY_ID, RESEARCH_BY_ID);
const price = calculatePrice(all.lines, 'moscow', COLLECTION_FEES);
lines.push('');
lines.push(`Все 7 чекапов: **${all.uniqueCount} уникальных исследований вместо ${all.totalBeforeDedupe}**, ${rub(price.researchTotal)} + взятие крови ${rub(price.feesTotal)} = **${rub(price.total)}** (без позиций без цены).`);
lines.push('');
for (const s of SPHERES) {
  const c = CHECKUP_BY_ID.get(s.checkupId)!;
  lines.push(`## ${s.defaultOrder}. ${s.name} — чекап «${c.name}»`);
  lines.push('');
  lines.push(c.purpose);
  lines.push('');
  lines.push('| Исследование (официальное название) | Код ДНКОМ | Код МЗ РФ | Цена | Биоматериал | Статус данных |');
  lines.push('|---|---|---|---:|---|---|');
  for (const id of c.researchIds) {
    const r = RESEARCH_BY_ID.get(id)!;
    lines.push(`| [${r.name}](${r.url}) | ${r.code || '**нет данных**'} | ${r.minzdravCode ?? '—'} | ${rub(r.price)} | ${bio[r.biomaterial]} | ${status[r.verification]} |`);
  }
  lines.push('');
  lines.push(`**Кому:** ${c.whoFor.join('; ')}.`);
  lines.push('');
  lines.push(`**Ограничения:** ${c.limitations.join('; ')}.`);
  lines.push('');
  lines.push(`**Подготовка:** ${c.preparation.join(' ')}`);
  lines.push('');
}
lines.push('## Каталог исследований и замечания для сверки');
lines.push('');
lines.push('| id | Исследование | Что оценивает | Подготовка | Замечание |');
lines.push('|---|---|---|---|---|');
for (const r of RESEARCHES) {
  lines.push(`| \`${r.id}\` | ${r.shortName} | ${r.measures} | ${r.preparation} | ${r.notes ?? '—'} |`);
}
lines.push('');
lines.push('## Плата за взятие биоматериала');
lines.push('');
for (const f of COLLECTION_FEES) lines.push(`- ${f.name}: ${rub(f.price)} — [страница](${f.url}), начисляется один раз за визит при наличии исследований крови.`);
lines.push('');
writeFileSync('docs/checkups-table.md', lines.join('\n'));
console.log('docs/checkups-table.md');
