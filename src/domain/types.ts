/**
 * Доменные сущности спецпроекта «Колесо года — 2027».
 * Конфигурация (сферы, чекапы, исследования) хранится в src/config и не зависит от UI.
 */

export type SphereId =
  | 'health'
  | 'career'
  | 'relationships'
  | 'emotions'
  | 'growth'
  | 'travel'
  | 'sleep';

export interface LifeSphere {
  id: SphereId;
  /** Полное название сферы в интерфейсе. */
  name: string;
  /** Короткая подпись для осей диаграммы. */
  shortName: string;
  description: string;
  /** Вопрос для пошагового (мобильного) сценария. */
  question2026: string;
  question2027: string;
  /** Фиксированный порядок: используется как последний критерий сортировки. */
  defaultOrder: number;
  checkupId: string;
  isActive: boolean;
}

export type Biomaterial = 'venous-blood' | 'urine';

export type VerificationStatus =
  /** Данные подтверждены по индексированной странице dnkom.ru (снимок поисковой выдачи). */
  | 'verified-snippet'
  /** Данные из вторичного источника, требуют сверки с каталогом. */
  | 'secondary'
  /** Данные не найдены, требуется заполнение ДНКОМ. */
  | 'missing';

export interface Research {
  /** Стабильный идентификатор внутри спецпроекта. Удаление дублей — по нему. */
  id: string;
  /** Внутренний код ДНКОМ (например, «18.104»). Пустая строка — код не получен. */
  code: string;
  /** Код номенклатуры медицинских услуг Минздрава РФ, если известен. */
  minzdravCode?: string;
  /** Официальное название из каталога ДНКОМ. */
  name: string;
  /** Короткое название для списков. */
  shortName: string;
  /** Что оценивает исследование — простыми словами. */
  measures: string;
  /** Стоимость в рублях; null — цена не получена. */
  price: number | null;
  currency: 'RUB';
  /** Регион, для которого указана цена. */
  region: string;
  url: string;
  biomaterial: Biomaterial;
  preparation: string;
  /** Дата сверки цены, ISO. */
  priceUpdatedAt: string;
  /** Список регионов, где исследование доступно. null — доступно во всех. */
  availableRegions: string[] | null;
  verification: VerificationStatus;
  /** Комментарий для контент-менеджера: что требует сверки. */
  notes?: string;
}

export interface Checkup {
  id: string;
  sphereId: SphereId;
  /** Маркетинговое название без кавычек: Перезагрузка */
  name: string;
  /** Краткое описание для карточки. */
  description: string;
  /** Для чего предназначен комплекс. */
  purpose: string;
  /** Кому может быть полезен. */
  whoFor: string[];
  /** Ограничения. */
  limitations: string[];
  researchIds: string[];
  medicalDisclaimer: string;
  preparation: string[];
  isActive: boolean;
}

/** Плата за взятие биоматериала — начисляется один раз на тип биоматериала в заказе. */
export interface CollectionFee {
  biomaterial: Biomaterial;
  code: string;
  name: string;
  price: number | null;
  region: string;
  url: string;
  verification: VerificationStatus;
}

export interface UserAssessment {
  sphereId: SphereId;
  currentScore: number;
  targetScore: number;
}

export type PriorityCategory = 'focus' | 'growth' | 'step' | 'keep' | 'lower';

export interface Recommendation {
  sphereId: SphereId;
  checkupId: string;
  currentScore: number;
  targetScore: number;
  delta: number;
  /**
   * Относительный прирост в процентах.
   * null — математически не определён (2026 = 0, 2027 > 0). Для сортировки такая сфера
   * получает наивысший относительный приоритет; пользователю бесконечность не показывается.
   */
  relativeGrowth: number | null;
  priority: PriorityCategory;
  /** Место в персональном плане (1..n) или null, если чекап не предлагается. */
  rank: number | null;
}
