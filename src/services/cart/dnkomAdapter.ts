import type { CartAdapter, CartResult } from './types';

/**
 * Каркас промышленного адаптера корзины ДНКОМ.
 *
 * НЕ ПОДКЛЮЧЁН: у сайта нет задокументированного публичного API добавления исследований
 * по коду. Корзина — https://dnkom.ru/personal/cart/, добавление выполняется кнопкой «В заказ»
 * на странице исследования. Требования к API, которое нужно предоставить команде сайта,
 * описаны в docs/integration.md. Ниже — ожидаемый контракт; endpoint задаётся при размещении.
 */
export function createDnkomCartAdapter(config: { endpoint: string | null; region: string }): CartAdapter {
  const notConfigured: CartResult = {
    ok: false,
    reason: 'not-configured',
    message: 'Интеграция с корзиной ДНКОМ не настроена',
  };
  return {
    id: 'dnkom',
    isDemo: false,
    async addToCart(items, context) {
      if (!config.endpoint) return notConfigured;
      try {
        const res = await fetch(config.endpoint, {
          method: 'POST',
          credentials: 'include', // корзина привязана к сессии пользователя на dnkom.ru
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            region: config.region,
            codes: items.map((i) => i.code),
            source: 'newyear2027',
            utm: context.utm,
          }),
        });
        if (!res.ok) return { ok: false, reason: 'rejected', message: `Корзина ответила ${res.status}` };
        const data = (await res.json()) as { cartUrl?: string };
        return { ok: true, demo: false, redirectUrl: data.cartUrl ?? 'https://dnkom.ru/personal/cart/' };
      } catch {
        return { ok: false, reason: 'network', message: 'Нет связи с корзиной' };
      }
    },
    async submitRequest() {
      return notConfigured;
    },
  };
}
