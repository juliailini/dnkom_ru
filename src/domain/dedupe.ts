import type { Checkup, Research } from './types';

export interface PlanLine {
  research: Research;
  /** Чекапы, в которые входит исследование (в порядке выбора). */
  checkupIds: string[];
}

export interface DedupeResult {
  lines: PlanLine[];
  /** Сумма исследований по всем выбранным чекапам до удаления повторов. */
  totalBeforeDedupe: number;
  uniqueCount: number;
  duplicatesRemoved: number;
  /** id исследований, указанных в чекапах, но отсутствующих в каталоге. */
  missingResearchIds: string[];
}

/**
 * Собирает список уникальных исследований для выбранных чекапов.
 *
 * Ключ дедупликации — research.id (в каталоге каждому id соответствует ровно один код ДНКОМ,
 * это проверяется тестом каталога). Объединение по похожему названию НЕ выполняется:
 * «Ферритин» и «Железо сывороточное» — разные исследования; панель «Липидный профиль» и
 * отдельный «Холестерин общий» — тоже разные позиции.
 *
 * Порядок строк — по порядку первого появления в выбранных чекапах (т. е. по рангу).
 */
export function dedupeResearches(
  selectedCheckupIds: readonly string[],
  checkups: ReadonlyMap<string, Checkup>,
  researches: ReadonlyMap<string, Research>,
): DedupeResult {
  const lines = new Map<string, PlanLine>();
  const missing = new Set<string>();
  let total = 0;

  const seenCheckups = new Set<string>();
  for (const checkupId of selectedCheckupIds) {
    if (seenCheckups.has(checkupId)) continue; // чекап выбран дважды — считаем один раз
    seenCheckups.add(checkupId);
    const checkup = checkups.get(checkupId);
    if (!checkup || !checkup.isActive) continue;

    const inThisCheckup = new Set<string>();
    for (const researchId of checkup.researchIds) {
      if (inThisCheckup.has(researchId)) continue; // защита от дубля внутри конфигурации
      inThisCheckup.add(researchId);
      const research = researches.get(researchId);
      if (!research) {
        missing.add(researchId);
        continue;
      }
      total += 1;
      const existing = lines.get(research.id);
      if (existing) existing.checkupIds.push(checkupId);
      else lines.set(research.id, { research, checkupIds: [checkupId] });
    }
  }

  const list = [...lines.values()];
  return {
    lines: list,
    totalBeforeDedupe: total,
    uniqueCount: list.length,
    duplicatesRemoved: total - list.length,
    missingResearchIds: [...missing],
  };
}
