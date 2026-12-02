import { useId, useState, type FormEvent } from 'react';
import { PRICE_REGION_LABEL } from '../config/catalog';
import type { DedupeResult } from '../domain/dedupe';
import { formatRub, type PriceBreakdown } from '../domain/pricing';
import { pluralize } from '../domain/ranking';
import { track } from '../services/analytics';
import { cartAdapter, type CartItem } from '../services/cart';
import { getUtm } from '../services/utm';
import { Dialog } from './Dialog';

interface Props {
  open: boolean;
  onClose: () => void;
  dedupe: DedupeResult;
  price: PriceBreakdown;
  checkupCount: number;
}

type Status =
  | { kind: 'idle' }
  | { kind: 'busy'; action: 'cart' | 'request' }
  | { kind: 'cart-ok'; url?: string }
  | { kind: 'request-ok'; orderId?: string }
  | { kind: 'error'; action: 'cart' | 'request'; message: string };

const plural = (n: number) => pluralize(n, ['исследование', 'исследования', 'исследований']);

export function OrderDialog({ open, onClose, dedupe, price, checkupCount }: Props) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [copied, setCopied] = useState(false);
  const formId = useId();

  const items: CartItem[] = dedupe.lines
    .filter(({ research }) => !price.unavailable.includes(research))
    .map(({ research }) => ({ researchId: research.id, code: research.code, name: research.name, price: research.price }));

  const toCart = async () => {
    setStatus({ kind: 'busy', action: 'cart' });
    const result = await cartAdapter.addToCart(items, { utm: getUtm() });
    track('wheel_cart_open', { adapter: cartAdapter.id, ok: result.ok, unique_count: items.length });
    if (result.ok) setStatus({ kind: 'cart-ok', url: result.redirectUrl });
    else setStatus({ kind: 'error', action: 'cart', message: result.message });
  };

  const phoneDigits = phone.replace(/\D/g, '');
  const phoneValid = /^[78]?\d{10}$/.test(phoneDigits);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!phoneValid || !consent) return;
    setStatus({ kind: 'busy', action: 'request' });
    const result = await cartAdapter.submitRequest(
      items,
      { name: name.trim(), phone: phoneDigits, consent: true },
      { utm: getUtm() },
    );
    if (result.ok) {
      track('wheel_order_submit', { adapter: cartAdapter.id, ok: true, unique_count: items.length, selected_count: checkupCount });
      setStatus({ kind: 'request-ok', orderId: result.orderId });
    } else {
      setStatus({ kind: 'error', action: 'request', message: result.message });
    }
  };

  const copyCodes = async () => {
    const text = dedupe.lines.map(({ research }) => `${research.code || '—'} ${research.name}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const busy = status.kind === 'busy';

  return (
    <Dialog open={open} onClose={onClose} title="Заявка на исследования" className="dialog--order">
      {cartAdapter.isDemo && (
        <p className="demo-note">
          <strong>Демонстрационный режим.</strong> Заявка и корзина не передаются в ДНКОМ: интеграция подключается
          после согласования с командой сайта.
        </p>
      )}

      <div className="order__summary">
        <p className="order__headline">
          {dedupe.uniqueCount} {plural(dedupe.uniqueCount)}
          {dedupe.duplicatesRemoved > 0 && <> вместо {dedupe.totalBeforeDedupe}</>}
        </p>
        {dedupe.duplicatesRemoved > 0 && (
          <p className="order__dedupe">
            Мы исключили повторяющиеся исследования, чтобы вам не пришлось сдавать их дважды.
          </p>
        )}
      </div>

      <ul className="order__lines">
        {dedupe.lines.map(({ research }) => {
          const unavailable = price.unavailable.includes(research);
          return (
            <li key={research.id} className={unavailable ? 'is-unavailable' : undefined}>
              <span className="order__name">
                {research.shortName}
                <span className="order__code">{research.code ? `код ${research.code}` : 'код уточняется'}</span>
              </span>
              <span className="order__price">
                {unavailable ? 'недоступно в регионе' : research.price !== null ? formatRub(research.price) : 'цена по запросу'}
              </span>
            </li>
          );
        })}
        {price.fees.map(({ fee, amount }) => (
          <li key={fee.biomaterial} className="order__fee">
            <span className="order__name">
              {fee.name}
              <span className="order__code">один раз за визит</span>
            </span>
            <span className="order__price">{amount !== null ? formatRub(amount) : 'по прайсу'}</span>
          </li>
        ))}
      </ul>

      <div className="order__total">
        <span>Итого{price.isComplete ? '' : ' без позиций с ценой по запросу'}</span>
        <strong>{formatRub(price.total)}</strong>
      </div>
      <p className="order__fineprint">
        Цены для региона «{PRICE_REGION_LABEL}», без учёта акций. Окончательную стоимость показывает корзина ДНКОМ.
      </p>

      <div className="order__actions">
        <button type="button" className="btn btn--primary btn--block" onClick={toCart} disabled={busy}>
          {busy && status.action === 'cart' ? 'Передаём…' : 'Перейти в корзину ДНКОМ'}
        </button>
      </div>

      <div role="status" aria-live="polite" className="order__status">
        {status.kind === 'cart-ok' && (
          <div className="result-note result-note--ok">
            <p>
              Исследования переданы{cartAdapter.isDemo ? ' (демо: состав сохранён в этой вкладке)' : ''}.
            </p>
            {status.url && !cartAdapter.isDemo && (
              <a className="btn btn--primary" href={status.url}>
                Открыть корзину
              </a>
            )}
          </div>
        )}
        {status.kind === 'error' && (
          <div className="result-note result-note--error">
            <p>
              {status.message}. Проверьте подключение и повторите попытку или скопируйте список кодов и оформите заказ
              на сайте ДНКОМ.
            </p>
            <div className="result-note__actions">
              {status.action === 'cart' && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={toCart}>
                  Повторить
                </button>
              )}
              <button type="button" className="btn btn--ghost btn--sm" onClick={copyCodes}>
                {copied ? 'Список скопирован' : 'Скопировать коды исследований'}
              </button>
            </div>
          </div>
        )}
      </div>

      {status.kind === 'request-ok' ? (
        <div className="result-note result-note--ok" role="status">
          <p>
            Заявка {status.orderId} принята{cartAdapter.isDemo ? ' в демо-режиме и никуда не отправлена' : ''}.
            {!cartAdapter.isDemo && ' Администратор свяжется с вами в рабочее время.'}
          </p>
        </div>
      ) : (
        <form className="order__form" id={formId} onSubmit={submit} noValidate>
          <h3>Или оставьте заявку — администратор перезвонит</h3>
          <div className="field">
            <label htmlFor={`${formId}-name`}>Имя</label>
            <input id={`${formId}-name`} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${formId}-phone`}>Телефон</label>
            <input
              id={`${formId}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 900 000-00-00"
              value={phone}
              aria-invalid={phone.length > 0 && !phoneValid}
              aria-describedby={`${formId}-phone-hint`}
              onChange={(e) => setPhone(e.target.value)}
            />
            <p className="field__hint" id={`${formId}-phone-hint`}>
              {phone.length > 0 && !phoneValid ? 'Введите 10 цифр номера, например +7 900 000-00-00' : 'Только для связи по заявке'}
            </p>
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              Даю согласие на обработку персональных данных в соответствии с{' '}
              <a href="https://dnkom.ru/" target="_blank" rel="noopener noreferrer">
                политикой ДНКОМ
              </a>
            </span>
          </label>
          <button type="submit" className="btn btn--dark btn--block" disabled={busy || !phoneValid || !consent}>
            {busy && status.action === 'request' ? 'Отправляем…' : 'Отправить заявку'}
          </button>
        </form>
      )}
    </Dialog>
  );
}
