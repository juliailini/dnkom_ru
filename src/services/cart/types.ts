export interface CartItem {
  researchId: string;
  /** Внутренний код ДНКОМ — основной ключ для передачи в корзину. */
  code: string;
  name: string;
  price: number | null;
}

export interface OrderContact {
  name: string;
  phone: string;
  /** Явное согласие на обработку персональных данных (152-ФЗ). */
  consent: true;
}

export type CartResult =
  | { ok: true; orderId?: string; redirectUrl?: string; demo: boolean }
  | { ok: false; reason: 'network' | 'rejected' | 'not-configured'; message: string };

/**
 * Интерфейс интеграции с корзиной/заявками ДНКОМ.
 * Публичного API для добавления исследований по коду не обнаружено — см. docs/integration.md.
 */
export interface CartAdapter {
  readonly id: 'demo' | 'dnkom';
  readonly isDemo: boolean;
  /** Передать исследования в корзину сайта и вернуть URL для перехода. */
  addToCart(items: CartItem[], context: { utm: Record<string, string | undefined> }): Promise<CartResult>;
  /** Отправить заявку (обратный звонок) со списком исследований. */
  submitRequest(
    items: CartItem[],
    contact: OrderContact,
    context: { utm: Record<string, string | undefined> },
  ): Promise<CartResult>;
}
