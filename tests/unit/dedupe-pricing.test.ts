import { describe, expect, it } from 'vitest';
import { dedupeResearches } from '../../src/domain/dedupe';
import { calculatePrice, formatRub } from '../../src/domain/pricing';
import { computeStats } from '../../src/domain/stats';
import { bloodFee, checkup, research } from './fixtures';

const R = [
  research('a', 100), research('b', 200), research('c', 300), research('d', 400),
  research('e', 500), research('f', 600), research('g', 700), research('h', 800),
  research('i', 900), research('j', 1000), research('k', 1100), research('l', 1200),
  research('m', 1300), research('n', 1400), research('o', 1500),
];
const researches = new Map(R.map((r) => [r.id, r]));

// Пример из ТЗ: 8 + 7 + 6 = 21 исследование, после удаления повторов — 15.
const c1 = checkup('c1', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
const c2 = checkup('c2', ['a', 'b', 'c', 'i', 'j', 'k', 'l']);
const c3 = checkup('c3', ['a', 'd', 'e', 'm', 'n', 'o']);
const checkups = new Map([c1, c2, c3].map((c) => [c.id, c]));

describe('dedupeResearches', () => {
  it('13. пример из ТЗ: 15 исследований вместо 21', () => {
    const r = dedupeResearches(['c1', 'c2', 'c3'], checkups, researches);
    expect(r.totalBeforeDedupe).toBe(21);
    expect(r.uniqueCount).toBe(15);
    expect(r.duplicatesRemoved).toBe(6);
    expect(r.lines.find((l) => l.research.id === 'a')!.checkupIds).toEqual(['c1', 'c2', 'c3']);
  });

  it('14. исследование остаётся, если входит хотя бы в один выбранный чекап', () => {
    const r = dedupeResearches(['c2', 'c3'], checkups, researches);
    const ids = r.lines.map((l) => l.research.id);
    expect(ids).toContain('a'); // есть в c2 и c3
    expect(ids).toContain('d'); // есть только в c3
    expect(ids).not.toContain('f'); // было только в c1
    expect(r.totalBeforeDedupe).toBe(13);
    expect(r.uniqueCount).toBe(12);
  });

  it('не объединяет разные исследования с похожими названиями', () => {
    const local = new Map([
      ['x1', research('x1', 100, { name: 'Ферритин', code: '14.149' })],
      ['x2', research('x2', 100, { name: 'Ферритин', code: '99.999', biomaterial: 'urine' })],
    ]);
    const cs = new Map([['p', checkup('p', ['x1'])], ['q', checkup('q', ['x2'])]]);
    expect(dedupeResearches(['p', 'q'], cs, local).uniqueCount).toBe(2);
  });

  it('сохраняет порядок по рангу выбранных чекапов', () => {
    const r = dedupeResearches(['c3', 'c1'], checkups, researches);
    expect(r.lines.slice(0, 3).map((l) => l.research.id)).toEqual(['a', 'd', 'e']);
  });

  it('пустой выбор', () => {
    const r = dedupeResearches([], checkups, researches);
    expect(r).toMatchObject({ uniqueCount: 0, totalBeforeDedupe: 0, duplicatesRemoved: 0 });
  });

  it('повторно выбранный чекап и неизвестные id не ломают расчёт', () => {
    const cs = new Map([...checkups, ['bad', checkup('bad', ['a', 'zzz', 'a'])]]);
    const r = dedupeResearches(['c1', 'c1', 'bad'], cs, researches);
    expect(r.totalBeforeDedupe).toBe(9);
    expect(r.uniqueCount).toBe(8);
    expect(r.missingResearchIds).toEqual(['zzz']);
  });
});

describe('calculatePrice', () => {
  it('сумма уникальных исследований + взятие крови один раз', () => {
    const d = dedupeResearches(['c1', 'c2'], checkups, researches);
    const p = calculatePrice(d.lines, 'moscow', [bloodFee]);
    const expected = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200].reduce((a, b) => a + b);
    expect(p.researchTotal).toBe(expected);
    expect(p.feesTotal).toBe(200);
    expect(p.total).toBe(expected + 200);
    expect(p.isComplete).toBe(true);
  });

  it('15. весь план', () => {
    const d = dedupeResearches(['c1', 'c2', 'c3'], checkups, researches);
    const p = calculatePrice(d.lines, 'moscow', [bloodFee]);
    expect(p.pricedCount).toBe(15);
    expect(p.researchTotal).toBe(R.reduce((s, r) => s + (r.price ?? 0), 0));
  });

  it('16. стоимость отсутствует — исследование не входит в сумму и помечается', () => {
    const lines = [{ research: research('a', 100), checkupIds: [] }, { research: research('z', null), checkupIds: [] }];
    const p = calculatePrice(lines, 'moscow', [bloodFee]);
    expect(p.researchTotal).toBe(100);
    expect(p.unpriced.map((r) => r.id)).toEqual(['z']);
    expect(p.isComplete).toBe(false);
  });

  it('17. исследование недоступно в регионе — исключено из суммы', () => {
    const lines = [
      { research: research('a', 100), checkupIds: [] },
      { research: research('y', 500, { availableRegions: ['spb'] }), checkupIds: [] },
    ];
    const p = calculatePrice(lines, 'moscow', [bloodFee]);
    expect(p.researchTotal).toBe(100);
    expect(p.unavailable.map((r) => r.id)).toEqual(['y']);
    expect(p.isComplete).toBe(false);
  });

  it('плата за взятие не начисляется, если нет исследований этого биоматериала', () => {
    const lines = [{ research: research('u', 300, { biomaterial: 'urine' }), checkupIds: [] }];
    const p = calculatePrice(lines, 'moscow', [bloodFee]);
    expect(p.feesTotal).toBe(0);
    expect(p.total).toBe(300);
  });

  it('пустой план — ноль без платы за взятие', () => {
    expect(calculatePrice([], 'moscow', [bloodFee]).total).toBe(0);
  });

  it('форматирует рубли с неразрывными пробелами', () => {
    expect(formatRub(12345)).toBe('12 345 ₽');
  });
});

describe('computeStats', () => {
  it('средние округляются до 0,1', () => {
    const s = computeStats([
      { sphereId: 'health', currentScore: 3, targetScore: 7 },
      { sphereId: 'career', currentScore: 5, targetScore: 9 },
      { sphereId: 'sleep', currentScore: 6, targetScore: 6 },
    ]);
    expect(s.average2026).toBe(4.7);
    expect(s.average2027).toBe(7.3);
    expect(s.averageDelta).toBe(2.7);
    expect(s.growthCount).toBe(2);
    expect(s.keepCount).toBe(1);
  });
});
