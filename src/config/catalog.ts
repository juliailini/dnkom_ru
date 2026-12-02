import { CHECKUPS } from './checkups';
import { RESEARCHES } from './researches';
import { SPHERES } from './spheres';

export { SPHERES, CHECKUPS, RESEARCHES };
export { COLLECTION_FEES, PRICE_REGION, PRICE_REGION_LABEL, PRICE_SNAPSHOT_DATE } from './researches';

export const SPHERE_BY_ID = new Map(SPHERES.map((s) => [s.id, s]));
export const CHECKUP_BY_ID = new Map(CHECKUPS.map((c) => [c.id, c]));
export const RESEARCH_BY_ID = new Map(RESEARCHES.map((r) => [r.id, r]));
export const ACTIVE_SPHERES = SPHERES.filter((s) => s.isActive).sort((a, b) => a.defaultOrder - b.defaultOrder);
