import { describe, expect, it } from 'vitest';
import { CHECKUPS, RESEARCHES, SPHERES, CHECKUP_BY_ID, RESEARCH_BY_ID } from '../../src/config/catalog';
import { dedupeResearches } from '../../src/domain/dedupe';
import { calculatePrice } from '../../src/domain/pricing';
import { COLLECTION_FEES } from '../../src/config/researches';

describe('каталог чекапов', () => {
  it('7 активных сфер, у каждой — существующий чекап, порядок уникален', () => {
    expect(SPHERES.filter((s) => s.isActive)).toHaveLength(7);
    for (const s of SPHERES) expect(CHECKUP_BY_ID.get(s.checkupId)?.sphereId).toBe(s.id);
    expect(new Set(SPHERES.map((s) => s.defaultOrder)).size).toBe(SPHERES.length);
    expect(SPHERES.find((s) => s.defaultOrder === 1)?.id).toBe('health');
  });

  it('все исследования чекапов есть в каталоге', () => {
    for (const c of CHECKUPS) for (const id of c.researchIds) expect(RESEARCH_BY_ID.has(id), `${c.id} → ${id}`).toBe(true);
  });

  it('id и непустые коды исследований уникальны — дедупликация по id корректна', () => {
    expect(new Set(RESEARCHES.map((r) => r.id)).size).toBe(RESEARCHES.length);
    const codes = RESEARCHES.map((r) => r.code).filter(Boolean);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('ссылки ведут на dnkom.ru, цены неотрицательные или отсутствуют', () => {
    for (const r of RESEARCHES) {
      expect(r.url.startsWith('https://dnkom.ru/')).toBe(true);
      if (r.price !== null) expect(r.price).toBeGreaterThan(0);
    }
  });

  it('весь план: повторы удаляются, стоимость считается по уникальным', () => {
    const d = dedupeResearches(CHECKUPS.map((c) => c.id), CHECKUP_BY_ID, RESEARCH_BY_ID);
    expect(d.totalBeforeDedupe).toBe(32);
    expect(d.uniqueCount).toBe(20);
    const p = calculatePrice(d.lines, 'moscow', COLLECTION_FEES);
    expect(p.unpriced.map((r) => r.id)).toEqual(['anti-hbs']);
    expect(p.feesTotal).toBe(330);
  });
});
