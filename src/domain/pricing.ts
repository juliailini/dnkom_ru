import type { Biomaterial, CollectionFee, Research } from './types';
import type { PlanLine } from './dedupe';

export interface PriceBreakdown {
  /** Сумма по исследованиям с известной ценой, доступным в регионе. */
  researchTotal: number;
  /** Плата за взятие биоматериала — один раз на каждый тип биоматериала. */
  fees: { fee: CollectionFee; amount: number | null }[];
  feesTotal: number;
  total: number;
  pricedCount: number;
  /** Исследования без актуальной цены — в сумму не входят. */
  unpriced: Research[];
  /** Исследования, недоступные в выбранном регионе — в сумму не входят. */
  unavailable: Research[];
  /** true, если сумма полная: все цены известны и всё доступно. */
  isComplete: boolean;
}

export function isAvailableInRegion(research: Research, region: string): boolean {
  return research.availableRegions === null || research.availableRegions.includes(region);
}

/**
 * Расчёт стоимости по фактически выбранным уникальным исследованиям.
 *
 * Правила (требуют подтверждения ДНКОМ, см. docs/approval-questions.md):
 *  - цена исследования берётся из каталога для региона;
 *  - взятие биоматериала (например, крови из вены) оплачивается один раз за визит
 *    на каждый тип биоматериала, если в заказе есть хотя бы одно исследование этого типа;
 *  - скидки, акции и промокоды не применяются — их рассчитывает корзина сайта;
 *  - удаление дублей не является скидкой: зачёркнутые цены не показываются.
 */
export function calculatePrice(
  lines: readonly PlanLine[],
  region: string,
  fees: readonly CollectionFee[],
): PriceBreakdown {
  let researchTotal = 0;
  let pricedCount = 0;
  const unpriced: Research[] = [];
  const unavailable: Research[] = [];
  const biomaterials = new Set<Biomaterial>();

  for (const { research } of lines) {
    if (!isAvailableInRegion(research, region)) {
      unavailable.push(research);
      continue;
    }
    biomaterials.add(research.biomaterial);
    if (research.price === null || !Number.isFinite(research.price) || research.price < 0) {
      unpriced.push(research);
      continue;
    }
    researchTotal += research.price;
    pricedCount += 1;
  }

  const appliedFees = fees
    .filter((f) => biomaterials.has(f.biomaterial))
    .map((fee) => ({ fee, amount: fee.price }));
  const feesTotal = appliedFees.reduce((sum, f) => sum + (f.amount ?? 0), 0);
  const feesComplete = appliedFees.every((f) => f.amount !== null);

  return {
    researchTotal,
    fees: appliedFees,
    feesTotal,
    total: researchTotal + feesTotal,
    pricedCount,
    unpriced,
    unavailable,
    isComplete: unpriced.length === 0 && unavailable.length === 0 && feesComplete,
  };
}

export function formatRub(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU').replace(/\s/g, ' ')} ₽`;
}
