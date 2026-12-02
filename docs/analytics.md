# Карта аналитических событий

Код: `src/services/analytics.ts`. Единый слой событий `track(event, params)` отправляет данные в подключаемые
приёмники:

- `dataLayer` — подключён (GTM / внутренняя аналитика ДНКОМ);
- `yandexMetrikaSink(counterId)` — подключается одной строкой при размещении: `registerSink(yandexMetrikaSink(<ID>))`,
  отправляет `ym(<ID>, 'reachGoal', event, params)`;
- `window.__wheelEvents` — журнал для QA и e2e-тестов (в продакшене можно отключить).

## Конфиденциальность

Параметры проходят через **белый список** (`ALLOWED_PARAMS`). В аналитику и рекламные системы **никогда** не
передаются:

- текст желания (передаётся только `has_wish: true/false`);
- оценки сфер и приросты;
- состав плана и названия чекапов: вместо `checkup_id` передаётся позиция карточки `rank` (по названию «Здоровье вдвоём»
  можно было бы предположить интерес к скринингу ИППП);
- контактные данные из формы заявки.

E2E-тест `аналитика не получает оценки, желание и состав плана` проверяет это автоматически.

## События

| Событие | Когда | Параметры |
|---|---|---|
| `wheel_banner_view` | Баннер на 50% в зоне видимости (один раз) | `placement` |
| `wheel_banner_click` | Клик по CTA баннера | `placement` |
| `wheel_start` | Первое касание ползунка или клик «Заполнить колесо года» (один раз) | `mechanic` |
| `wheel_sphere_complete` | Сфера подтверждена (ползунок, «Подтвердить», «Дальше») | `step` (1–7), `mechanic` |
| `wheel_complete` | Клик «Получить мой план», все сферы подтверждены | `mechanic`, `has_wish`, `plan_size` |
| `wheel_result_view` | Показан экран результата | `plan_size`, `has_wish` |
| `wheel_checkup_view` | Раскрыты подробности чекапа | `rank` |
| `wheel_checkup_add` / `wheel_checkup_remove` | «В заявку» / снятие | `rank`, `selected_count` |
| `wheel_full_plan_add` | «Весь план в заявку» | `plan_size`, `unique_count`, `duplicates_removed` |
| `wheel_cart_open` | Попытка передачи в корзину | `adapter`, `ok`, `unique_count` |
| `wheel_order_submit` | Успешная отправка заявки | `adapter`, `ok`, `unique_count`, `selected_count` |
| `wheel_share` | Системное меню «Поделиться» или копирование ссылки | `method` (`native` / `copy_link`), `format` |
| `wheel_save` | Сохранение изображения или печать / PDF плана | `method` (`image` / `print`), `format` |
| `wheel_restart` | «Пройти заново» | — |

Во все события добавляются варианты A/B-тестов: `ab_headline`, `ab_cta`, `ab_mechanic`, `ab_result`, `ab_cards`,
`ab_final_cta`, `ab_viral`.

## Воронка

`wheel_banner_view → wheel_banner_click → wheel_start → wheel_complete → wheel_result_view → wheel_checkup_add |
wheel_full_plan_add → wheel_order_submit → оплаченный заказ (CRM / ЛИС ДНКОМ)`.

Последний шаг на стороне спецпроекта не виден. Его связывают с заказом через UTM-метки
(`utm_campaign=newyear2027`), которые адаптер корзины передаёт вместе со списком кодов (см. [integration.md](integration.md)).

## KPI и источник

| KPI | Формула / источник |
|---|---|
| CTR баннера | `banner_click / banner_view` |
| Конверсия в начало | `wheel_start / уникальные визиты страницы` |
| Completion rate | `wheel_complete / wheel_start` |
| Среднее время прохождения | разница времени `wheel_start` → `wheel_complete` в Метрике (визиты) |
| Конверсия в добавление | (`checkup_add` ∪ `full_plan_add`) / `result_view` |
| Конверсия в заявку | `order_submit` / `result_view` |
| Конверсия в оплаченный заказ, средний чек, исследований в заказе, выручка, доля новых пациентов | CRM / ЛИС ДНКОМ по `utm_campaign=newyear2027` |
| CPA, CPO, ROMI | расходы на продвижение / заявки, заказы, (выручка − расходы) / расходы |
| Share rate | `wheel_share / wheel_result_view` |

## UTM

`src/services/utm.ts`: метки `utm_*` сохраняются при входе в `sessionStorage`, переживают переходы между экранами и
перезагрузку и передаются адаптеру корзины (`context.utm`). Баннер добавляет
`utm_source=dnkom.ru&utm_medium=banner&utm_campaign=newyear2027&utm_content=main_desktop|main_mobile`, ссылка
«Поделиться» — `utm_source=share|share_link&utm_medium=social`.
