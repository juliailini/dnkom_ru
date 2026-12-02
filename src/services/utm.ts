/**
 * Сохранение UTM-меток между этапами спецпроекта и при передаче в корзину.
 * Метки читаются из URL при первом входе и хранятся в sessionStorage.
 */
const KEY = 'dnkom-wheel-2027:utm';
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export function captureUtm(search: string = window.location.search): Utm {
  const params = new URLSearchParams(search);
  const fromUrl: Utm = {};
  for (const k of UTM_KEYS) {
    const v = params.get(k);
    if (v) fromUrl[k] = v.slice(0, 200);
  }
  let stored: Utm = {};
  try {
    stored = JSON.parse(window.sessionStorage.getItem(KEY) ?? '{}') as Utm;
  } catch {
    stored = {};
  }
  const merged = Object.keys(fromUrl).length ? fromUrl : stored;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* noop */
  }
  return merged;
}

export function getUtm(): Utm {
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? '{}') as Utm;
  } catch {
    return {};
  }
}

/** Добавляет сохранённые UTM к URL (не перезаписывая уже указанные). */
export function withUtm(url: string, utm: Utm = getUtm()): string {
  const u = new URL(url, window.location.origin);
  for (const [k, v] of Object.entries(utm)) {
    if (v && !u.searchParams.has(k)) u.searchParams.set(k, v);
  }
  return u.origin === window.location.origin ? u.pathname + u.search + u.hash : u.toString();
}
