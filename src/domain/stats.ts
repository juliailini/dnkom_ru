import type { UserAssessment } from './types';

export interface WheelStats {
  average2026: number;
  average2027: number;
  averageDelta: number;
  growthCount: number;
  keepCount: number;
  lowerCount: number;
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Средние — среднее арифметическое всех оценок, округление до 0,1.
 * Не является медицинским показателем.
 */
export function computeStats(assessments: readonly UserAssessment[]): WheelStats {
  const n = assessments.length || 1;
  const sum2026 = assessments.reduce((s, a) => s + a.currentScore, 0);
  const sum2027 = assessments.reduce((s, a) => s + a.targetScore, 0);
  return {
    average2026: round1(sum2026 / n),
    average2027: round1(sum2027 / n),
    averageDelta: round1((sum2027 - sum2026) / n),
    growthCount: assessments.filter((a) => a.targetScore > a.currentScore).length,
    keepCount: assessments.filter((a) => a.targetScore === a.currentScore).length,
    lowerCount: assessments.filter((a) => a.targetScore < a.currentScore).length,
  };
}

export function formatScore(n: number): string {
  return n.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
