import type {
  LifeSphere,
  PriorityCategory,
  Recommendation,
  UserAssessment,
} from './types';

export const SCORE_MIN = 0;
export const SCORE_MAX = 10;

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return SCORE_MIN;
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, Math.round(value)));
}

/**
 * Относительный прирост в процентах.
 * currentScore = 0 и targetScore > 0 → null (не определён, наивысший приоритет при сортировке).
 * currentScore = 0 и targetScore = 0 → 0.
 */
export function relativeGrowth(currentScore: number, targetScore: number): number | null {
  if (currentScore > 0) return ((targetScore - currentScore) / currentScore) * 100;
  return targetScore > 0 ? null : 0;
}

export function categorize(delta: number): PriorityCategory {
  if (delta >= 4) return 'focus';
  if (delta >= 2) return 'growth';
  if (delta === 1) return 'step';
  if (delta === 0) return 'keep';
  return 'lower';
}

/** Значение для сравнения: неопределённый рост (с нуля) — выше любого конечного. */
function relativeSortKey(rel: number | null): number {
  return rel === null ? Number.POSITIVE_INFINITY : rel;
}

export interface RankingResult {
  /** Сферы с delta > 0 — чекап в персональном плане, отсортированы по правилам 7.3. */
  plan: Recommendation[];
  /** delta = 0 — «Сохранить достигнутое». */
  keep: Recommendation[];
  /** delta < 0 — «Изменение приоритетов». */
  lowered: Recommendation[];
}

/**
 * Ранжирование (раздел 7 ТЗ):
 *  1) абсолютный прирост по убыванию;
 *  2) относительный прирост по убыванию (рост «с нуля» — наивысший);
 *  3) фиксированный порядок сфер (defaultOrder по возрастанию, «Здоровье и тело» = 1).
 * Сортировка детерминирована; цена и маржинальность чекапа не используются.
 */
export function rankAssessments(
  assessments: UserAssessment[],
  spheres: LifeSphere[],
): RankingResult {
  const sphereById = new Map(spheres.filter((s) => s.isActive).map((s) => [s.id, s]));

  const all: Recommendation[] = assessments
    .filter((a) => sphereById.has(a.sphereId))
    .map((a) => {
      const sphere = sphereById.get(a.sphereId)!;
      const currentScore = clampScore(a.currentScore);
      const targetScore = clampScore(a.targetScore);
      const delta = targetScore - currentScore;
      return {
        sphereId: a.sphereId,
        checkupId: sphere.checkupId,
        currentScore,
        targetScore,
        delta,
        relativeGrowth: relativeGrowth(currentScore, targetScore),
        priority: categorize(delta),
        rank: null,
      };
    });

  const order = (r: Recommendation) => sphereById.get(r.sphereId)!.defaultOrder;
  const sorted = [...all].sort((a, b) => {
    const byDelta = b.delta - a.delta;
    if (byDelta !== 0) return byDelta;
    const ra = relativeSortKey(a.relativeGrowth);
    const rb = relativeSortKey(b.relativeGrowth);
    if (ra !== rb) return rb > ra ? 1 : -1;
    return order(a) - order(b);
  });

  const plan = sorted.filter((r) => r.delta > 0).map((r, i) => ({ ...r, rank: i + 1 }));
  const byOrder = (a: Recommendation, b: Recommendation) => order(a) - order(b);
  const keep = all.filter((r) => r.delta === 0).sort(byOrder);
  const lowered = all.filter((r) => r.delta < 0).sort(byOrder);

  return { plan, keep, lowered };
}

export const PRIORITY_LABELS: Record<PriorityCategory, string> = {
  focus: 'Главный фокус года',
  growth: 'Зона роста',
  step: 'Небольшой шаг',
  keep: 'Сохранение результата',
  lower: 'Снижение приоритета',
};

/** Форматирование относительного роста для людей: без «∞%». */
export function formatRelativeGrowth(rel: number | null): string {
  if (rel === null) return 'с нуля';
  const rounded = Math.round(rel * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`;
}

export function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return '0';
}

export function pluralize(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function formatPoints(delta: number): string {
  return `${formatDelta(delta)} ${pluralize(delta, ['балл', 'балла', 'баллов'])}`;
}
