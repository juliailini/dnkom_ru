import { demoCartAdapter } from './demoAdapter';
import type { CartAdapter } from './types';

export type { CartAdapter, CartItem, CartResult, OrderContact } from './types';

/** Активный адаптер. После получения API от ДНКОМ заменить на createDnkomCartAdapter(...). */
export const cartAdapter: CartAdapter = demoCartAdapter;
