/**
 * A/B-тесты маркетинговых гипотез (раздел 17 ТЗ).
 * Варианты меняют только тексты и способ подачи — не логику ранжирования и не состав чекапов.
 *
 * Назначение варианта: параметр URL (?ab_headline=B) → сохранённый вариант посетителя →
 * детерминированное распределение 50/50. По умолчанию для QA все тесты выключены
 * (EXPERIMENTS_ENABLED=false) и показывается вариант A.
 */
export const EXPERIMENTS_ENABLED = false;

export const EXPERIMENTS = {
  headline: { A: 'Подведите итоги 2026 и загадайте 2027', B: 'Каким станет ваш 2027?' },
  cta: { A: 'Заполнить колесо года', B: 'Создать план на 2027' },
  /** A — все сферы на одном экране, B — пошаговое прохождение. На телефоне по умолчанию — B. */
  mechanic: { A: 'all', B: 'steps' },
  result: { A: 'План лабораторных исследований', B: 'План заботы о здоровье' },
  cards: { A: 'brief', B: 'extended' },
  final_cta: { A: 'Весь план в заявку', B: 'Выбрать мои исследования' },
  viral: { A: 'Поделиться результатом', B: 'Сохранить колесо года' },
} as const;

export type ExperimentKey = keyof typeof EXPERIMENTS;
export type Variant = 'A' | 'B';
export type Assignment = Record<ExperimentKey, Variant>;

const STORAGE_KEY = 'dnkom-wheel-2027:ab';

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function assignVariants(search = window.location.search): { assignment: Assignment; explicit: Partial<Assignment> } {
  const params = new URLSearchParams(search);
  let stored: Partial<Assignment> & { seed?: string } = {};
  try {
    stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    stored = {};
  }
  const seed = stored.seed ?? Math.random().toString(36).slice(2);
  const assignment = {} as Assignment;
  const explicit: Partial<Assignment> = {};
  for (const key of Object.keys(EXPERIMENTS) as ExperimentKey[]) {
    const fromUrl = params.get(`ab_${key}`)?.toUpperCase();
    if (fromUrl === 'A' || fromUrl === 'B') {
      assignment[key] = fromUrl;
      explicit[key] = fromUrl;
    } else if (EXPERIMENTS_ENABLED) {
      assignment[key] = stored[key] ?? (hash(seed + key) % 2 === 0 ? 'A' : 'B');
    } else {
      assignment[key] = 'A';
    }
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...assignment, seed }));
  } catch {
    /* noop */
  }
  return { assignment, explicit };
}

export function copy<K extends ExperimentKey>(assignment: Assignment, key: K): string {
  const variants: Record<Variant, string> = EXPERIMENTS[key];
  return variants[assignment[key]];
}
