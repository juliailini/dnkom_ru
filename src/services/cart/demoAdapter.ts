import type { CartAdapter, CartItem, CartResult } from './types';

/**
 * ДЕМОНСТРАЦИОННЫЙ адаптер. Ничего не отправляет в ДНКОМ.
 * Сохраняет «заявку» в sessionStorage, чтобы QA мог проверить переданный состав.
 * Для проверки ошибки передачи откройте страницу с параметром ?cart=fail.
 */
const STORAGE_KEY = 'dnkom-wheel-2027:demo-order';

function shouldFail(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('cart') === 'fail';
  } catch {
    return false;
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function persist(kind: string, items: CartItem[], extra: Record<string, unknown>) {
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ kind, codes: items.map((i) => i.code || i.researchId), at: new Date().toISOString(), ...extra }),
    );
  } catch {
    /* noop */
  }
}

export const demoCartAdapter: CartAdapter = {
  id: 'demo',
  isDemo: true,
  async addToCart(items, context): Promise<CartResult> {
    await delay(450);
    if (shouldFail()) {
      return { ok: false, reason: 'network', message: 'Не удалось передать исследования в корзину' };
    }
    persist('cart', items, { utm: context.utm });
    return { ok: true, demo: true, redirectUrl: 'https://dnkom.ru/personal/cart/' };
  },
  async submitRequest(items, contact, context): Promise<CartResult> {
    await delay(650);
    if (shouldFail()) {
      return { ok: false, reason: 'network', message: 'Не удалось отправить заявку' };
    }
    // Персональные данные в демо-режиме не сохраняются — только факт отправки и состав.
    persist('request', items, { utm: context.utm, hasContact: Boolean(contact.phone) });
    return { ok: true, demo: true, orderId: `DEMO-${Date.now().toString(36).toUpperCase()}` };
  },
};
