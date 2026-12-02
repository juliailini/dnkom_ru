import type { Checkup, CollectionFee, LifeSphere, Research, SphereId } from '../../src/domain/types';

export const sphereIds: SphereId[] = ['health', 'career', 'relationships', 'emotions', 'growth', 'travel', 'sleep'];

export const spheres: LifeSphere[] = sphereIds.map((id, i) => ({
  id,
  name: id,
  shortName: id,
  description: '',
  question2026: '',
  question2027: '',
  defaultOrder: i + 1,
  checkupId: `c-${id}`,
  isActive: true,
}));

export function research(id: string, price: number | null, extra: Partial<Research> = {}): Research {
  return {
    id,
    code: `code-${id}`,
    name: id,
    shortName: id,
    measures: '',
    price,
    currency: 'RUB',
    region: 'moscow',
    url: `https://dnkom.ru/${id}/`,
    biomaterial: 'venous-blood',
    preparation: '',
    priceUpdatedAt: '2026-12-02',
    availableRegions: null,
    verification: 'verified-snippet',
    ...extra,
  };
}

export function checkup(id: string, researchIds: string[]): Checkup {
  return {
    id,
    sphereId: 'health',
    name: id,
    description: '',
    purpose: '',
    whoFor: [],
    limitations: [],
    researchIds,
    medicalDisclaimer: '',
    preparation: [],
    isActive: true,
  };
}

export const bloodFee: CollectionFee = {
  biomaterial: 'venous-blood',
  code: 'fee-blood',
  name: 'Взятие крови из вены',
  price: 200,
  region: 'moscow',
  url: '',
  verification: 'verified-snippet',
};
