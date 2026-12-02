/**
 * Единый слой аналитических событий, не зависящий от платформы.
 *
 * Отправка идёт в «приёмники» (sinks): dataLayer (GTM / внутренняя аналитика ДНКОМ)
 * и Яндекс Метрику (reachGoal). Новые системы подключаются добавлением приёмника.
 *
 * Конфиденциальность: параметры событий проходят через белый список. Оценки сфер,
 * текст желания, медицинские сведения и состав плана (какие именно чекапы выбраны)
 * не передаются никогда — только обезличенные счётчики и варианты A/B-тестов.
 */

export type WheelEvent =
  | 'wheel_banner_view'
  | 'wheel_banner_click'
  | 'wheel_start'
  | 'wheel_sphere_complete'
  | 'wheel_complete'
  | 'wheel_result_view'
  | 'wheel_checkup_view'
  | 'wheel_checkup_add'
  | 'wheel_checkup_remove'
  | 'wheel_full_plan_add'
  | 'wheel_cart_open'
  | 'wheel_order_submit'
  | 'wheel_share'
  | 'wheel_save'
  | 'wheel_restart';

export type EventParams = Record<string, string | number | boolean | undefined>;

/** Разрешённые параметры. Всё остальное отбрасывается. */
const ALLOWED_PARAMS = new Set([
  'placement', // banner placement: desktop | mobile
  'mechanic', // all | steps
  'step', // номер шага сферы 1..7 (без значения оценки)
  'rank', // позиция карточки в плане 1..7 (без названия чекапа)
  'plan_size', // сколько чекапов в плане
  'selected_count', // сколько чекапов выбрано
  'unique_count', // сколько уникальных исследований
  'duplicates_removed',
  'has_wish', // заполнено ли желание (без текста)
  'method', // share: native | download | copy_link; save: print | image
  'format', // square | story
  'adapter', // demo | dnkom
  'ok',
  'ab_headline',
  'ab_cta',
  'ab_mechanic',
  'ab_result',
  'ab_cards',
  'ab_final_cta',
  'ab_viral',
]);

export interface AnalyticsSink {
  name: string;
  send(event: WheelEvent, params: EventParams): void;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    ym?: (id: number, method: string, ...args: unknown[]) => void;
    /** Журнал событий для QA и e2e-тестов. */
    __wheelEvents?: { event: WheelEvent; params: EventParams }[];
  }
}

export function sanitize(params: EventParams = {}): EventParams {
  const out: EventParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (!ALLOWED_PARAMS.has(k) || v === undefined) continue;
    if (typeof v === 'string') out[k] = v.slice(0, 40);
    else out[k] = v;
  }
  return out;
}

export const dataLayerSink: AnalyticsSink = {
  name: 'dataLayer',
  send(event, params) {
    window.dataLayer = window.dataLayer ?? [];
    window.dataLayer.push({ event, ...params });
  },
};

/** Номер счётчика Метрики задаётся при размещении (см. docs/analytics.md). */
export function yandexMetrikaSink(counterId: number): AnalyticsSink {
  return {
    name: 'yandex-metrika',
    send(event, params) {
      if (typeof window.ym === 'function') window.ym(counterId, 'reachGoal', event, params);
    },
  };
}

const qaSink: AnalyticsSink = {
  name: 'qa-log',
  send(event, params) {
    window.__wheelEvents = window.__wheelEvents ?? [];
    window.__wheelEvents.push({ event, params });
  },
};

const sinks: AnalyticsSink[] = [dataLayerSink, qaSink];
let globalParams: EventParams = {};

export function registerSink(sink: AnalyticsSink) {
  if (!sinks.some((s) => s.name === sink.name)) sinks.push(sink);
}

export function setGlobalParams(params: EventParams) {
  globalParams = sanitize({ ...globalParams, ...params });
}

const onceFired = new Set<string>();

export function track(event: WheelEvent, params?: EventParams) {
  const payload = { ...globalParams, ...sanitize(params) };
  for (const sink of sinks) {
    try {
      sink.send(event, payload);
    } catch {
      /* сбой аналитики не должен ломать интерфейс */
    }
  }
}

/** Событие, которое должно уйти один раз за загрузку страницы (просмотры). */
export function trackOnce(key: string, event: WheelEvent, params?: EventParams) {
  if (onceFired.has(key)) return;
  onceFired.add(key);
  track(event, params);
}
