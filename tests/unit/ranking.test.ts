import { describe, expect, it } from 'vitest';
import {
  categorize,
  formatRelativeGrowth,
  rankAssessments,
  relativeGrowth,
} from '../../src/domain/ranking';
import type { SphereId, UserAssessment } from '../../src/domain/types';
import { sphereIds, spheres } from './fixtures';

const make = (pairs: Partial<Record<SphereId, [number, number]>>, fill: [number, number] = [5, 5]): UserAssessment[] =>
  sphereIds.map((id) => {
    const [c, t] = pairs[id] ?? fill;
    return { sphereId: id, currentScore: c, targetScore: t };
  });

describe('relativeGrowth', () => {
  it('считает процент от текущей оценки', () => {
    expect(relativeGrowth(2, 6)).toBe(200);
    expect(relativeGrowth(4, 8)).toBe(100);
    expect(relativeGrowth(7, 6)).toBeCloseTo(-14.2857, 3);
  });
  it('0 → >0: не определён (null), 0 → 0: ноль', () => {
    expect(relativeGrowth(0, 5)).toBeNull();
    expect(relativeGrowth(0, 0)).toBe(0);
  });
  it('не показывает бесконечность пользователю', () => {
    expect(formatRelativeGrowth(null)).toBe('с нуля');
    expect(formatRelativeGrowth(133.333)).toBe('+133,3%');
    expect(formatRelativeGrowth(-14.2857)).toBe('−14,3%');
  });
});

describe('categorize', () => {
  it.each([
    [10, 'focus'], [4, 'focus'], [3, 'growth'], [2, 'growth'], [1, 'step'], [0, 'keep'], [-1, 'lower'], [-10, 'lower'],
  ] as const)('delta %i → %s', (delta, cat) => {
    expect(categorize(delta)).toBe(cat);
  });
});

describe('rankAssessments', () => {
  it('тестовый пример из ТЗ (7.6)', () => {
    const result = rankAssessments(
      make({
        growth: [3, 7],
        career: [5, 9],
        health: [6, 9],
        travel: [3, 5],
        relationships: [7, 8],
        emotions: [5, 5],
        sleep: [7, 6],
      }),
      spheres,
    );
    expect(result.plan.map((r) => [r.sphereId, r.rank])).toEqual([
      ['growth', 1],
      ['career', 2],
      ['health', 3],
      ['travel', 4],
      ['relationships', 5],
    ]);
    expect(result.keep.map((r) => r.sphereId)).toEqual(['emotions']);
    expect(result.lowered.map((r) => r.sphereId)).toEqual(['sleep']);
    expect(result.plan[0].priority).toBe('focus');
    expect(result.plan[2].priority).toBe('growth');
    expect(result.plan[4].priority).toBe('step');
  });

  it('1. все сферы с положительным приростом — все в плане', () => {
    const r = rankAssessments(make({}, [3, 8]), spheres);
    expect(r.plan).toHaveLength(7);
    expect(r.keep).toHaveLength(0);
    // полная ничья → фиксированный порядок, «Здоровье и тело» первым
    expect(r.plan.map((x) => x.sphereId)).toEqual(sphereIds);
  });

  it('2. все без изменений — план пуст, всё в «сохранить»', () => {
    const r = rankAssessments(make({}, [6, 6]), spheres);
    expect(r.plan).toHaveLength(0);
    expect(r.keep).toHaveLength(7);
  });

  it('3. все с отрицательным приростом — план пуст', () => {
    const r = rankAssessments(make({}, [8, 5]), spheres);
    expect(r.plan).toHaveLength(0);
    expect(r.lowered).toHaveLength(7);
  });

  it('4. прирост только в одной сфере', () => {
    const r = rankAssessments(make({ sleep: [4, 9] }), spheres);
    expect(r.plan.map((x) => x.sphereId)).toEqual(['sleep']);
    expect(r.plan[0].rank).toBe(1);
  });

  it('5. равный абсолютный прирост → решает относительный', () => {
    const r = rankAssessments(make({ health: [4, 8], sleep: [2, 6] }), spheres);
    expect(r.plan.map((x) => x.sphereId)).toEqual(['sleep', 'health']);
  });

  it('относительный рост не важнее абсолютного', () => {
    const r = rankAssessments(make({ health: [6, 9], travel: [1, 3] }), spheres);
    expect(r.plan.map((x) => x.sphereId)).toEqual(['health', 'travel']);
  });

  it('6. полное совпадение → фиксированный порядок сфер', () => {
    const r = rankAssessments(make({ sleep: [4, 8], career: [4, 8], health: [4, 8] }), spheres);
    expect(r.plan.map((x) => x.sphereId)).toEqual(['health', 'career', 'sleep']);
  });

  it('7. текущая оценка 0 — наивысший относительный приоритет при равном приросте', () => {
    const r = rankAssessments(make({ health: [1, 4], travel: [0, 3] }), spheres);
    expect(r.plan.map((x) => x.sphereId)).toEqual(['travel', 'health']);
    expect(r.plan[0].relativeGrowth).toBeNull();
  });

  it('8. текущая оценка 10 — рост невозможен, только сохранение или снижение', () => {
    const r = rankAssessments(make({ health: [10, 10], career: [10, 7] }), spheres);
    expect(r.keep.map((x) => x.sphereId)).toContain('health');
    expect(r.lowered.map((x) => x.sphereId)).toEqual(['career']);
  });

  it('9. все оценки минимальные', () => {
    const r = rankAssessments(make({}, [0, 0]), spheres);
    expect(r.plan).toHaveLength(0);
    expect(r.keep).toHaveLength(7);
  });

  it('10. все оценки максимальные', () => {
    const r = rankAssessments(make({}, [10, 10]), spheres);
    expect(r.plan).toHaveLength(0);
    expect(r.keep).toHaveLength(7);
  });

  it('0 → 10: максимальный прирост и категория «Главный фокус года»', () => {
    const r = rankAssessments(make({ growth: [0, 10] }), spheres);
    expect(r.plan[0]).toMatchObject({ sphereId: 'growth', delta: 10, priority: 'focus', relativeGrowth: null });
  });

  it('сортировка детерминирована и не зависит от порядка входа', () => {
    const input = make({ growth: [3, 7], career: [5, 9], health: [4, 8], sleep: [2, 3] });
    const a = rankAssessments(input, spheres).plan.map((x) => x.sphereId);
    const b = rankAssessments([...input].reverse(), spheres).plan.map((x) => x.sphereId);
    expect(a).toEqual(b);
  });

  it('нормализует значения вне диапазона и дробные', () => {
    const r = rankAssessments(make({ health: [-3, 14.4] }), spheres);
    expect(r.plan[0]).toMatchObject({ currentScore: 0, targetScore: 10, delta: 10 });
  });

  it('игнорирует неактивные сферы', () => {
    const custom = spheres.map((s) => (s.id === 'travel' ? { ...s, isActive: false } : s));
    const r = rankAssessments(make({ travel: [1, 9] }), custom);
    expect(r.plan).toHaveLength(0);
  });
});
