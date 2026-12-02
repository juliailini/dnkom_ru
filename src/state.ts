import { ACTIVE_SPHERES } from './config/catalog';
import { clampScore } from './domain/ranking';
import type { SphereId, UserAssessment } from './domain/types';

export type Screen = 'intro' | 'assess' | 'wish' | 'building' | 'result';

export interface Scores {
  current: number;
  target: number;
}

export interface WheelState {
  screen: Screen;
  scores: Record<SphereId, Scores>;
  /** Сферы, оценки которых пользователь подтвердил или изменил. */
  confirmed: SphereId[];
  wish: string;
  /** Индекс сферы в пошаговом режиме. */
  step: number;
  /** Выбранные чекапы (id). */
  selected: string[];
  started: boolean;
}

export const WISH_MAX = 300;

/**
 * Стартовые значения — только для знакомства с механикой: 5 и 5 во всех сферах.
 * Пока сфера не подтверждена, значения отображаются как предварительные.
 */
export function initialState(): WheelState {
  const scores = {} as Record<SphereId, Scores>;
  for (const s of ACTIVE_SPHERES) scores[s.id] = { current: 5, target: 5 };
  return { screen: 'intro', scores, confirmed: [], wish: '', step: 0, selected: [], started: false };
}

export type Action =
  | { type: 'start' }
  | { type: 'goto'; screen: Screen }
  | { type: 'set-score'; sphereId: SphereId; field: keyof Scores; value: number }
  | { type: 'confirm'; sphereIds: SphereId[] }
  | { type: 'step'; step: number }
  | { type: 'wish'; value: string }
  | { type: 'select'; checkupIds: string[] }
  | { type: 'toggle'; checkupId: string }
  | { type: 'restart' };

export function reducer(state: WheelState, action: Action): WheelState {
  switch (action.type) {
    case 'start':
      return { ...state, started: true, screen: 'assess' };
    case 'goto':
      return { ...state, screen: action.screen };
    case 'set-score': {
      const prev = state.scores[action.sphereId];
      const value = clampScore(action.value);
      const confirmed = state.confirmed.includes(action.sphereId)
        ? state.confirmed
        : [...state.confirmed, action.sphereId];
      return {
        ...state,
        started: true,
        confirmed,
        scores: { ...state.scores, [action.sphereId]: { ...prev, [action.field]: value } },
      };
    }
    case 'confirm': {
      const set = new Set([...state.confirmed, ...action.sphereIds]);
      return { ...state, confirmed: ACTIVE_SPHERES.map((s) => s.id).filter((id) => set.has(id)) };
    }
    case 'step':
      return { ...state, step: Math.max(0, Math.min(ACTIVE_SPHERES.length - 1, action.step)) };
    case 'wish':
      return { ...state, wish: action.value.slice(0, WISH_MAX) };
    case 'select':
      return { ...state, selected: [...new Set(action.checkupIds)] };
    case 'toggle':
      return {
        ...state,
        selected: state.selected.includes(action.checkupId)
          ? state.selected.filter((id) => id !== action.checkupId)
          : [...state.selected, action.checkupId],
      };
    case 'restart':
      return { ...initialState(), screen: 'assess', started: true };
    default:
      return state;
  }
}

export function toAssessments(scores: WheelState['scores']): UserAssessment[] {
  return ACTIVE_SPHERES.map((s) => ({
    sphereId: s.id,
    currentScore: scores[s.id]?.current ?? 5,
    targetScore: scores[s.id]?.target ?? 5,
  }));
}

/** Восстановление из sessionStorage с проверкой структуры. */
export function hydrate(saved: unknown): WheelState | null {
  if (!saved || typeof saved !== 'object') return null;
  const s = saved as Partial<WheelState>;
  const base = initialState();
  if (!s.scores) return null;
  for (const sphere of ACTIVE_SPHERES) {
    const v = (s.scores as Record<string, Scores>)[sphere.id];
    if (v) base.scores[sphere.id] = { current: clampScore(v.current), target: clampScore(v.target) };
  }
  const validIds = new Set(ACTIVE_SPHERES.map((x) => x.id));
  const screen: Screen = s.screen === 'building' ? 'result' : (s.screen ?? 'intro');
  return {
    ...base,
    screen: ['intro', 'assess', 'wish', 'result'].includes(screen) ? screen : 'intro',
    confirmed: (s.confirmed ?? []).filter((id) => validIds.has(id)),
    wish: typeof s.wish === 'string' ? s.wish.slice(0, WISH_MAX) : '',
    step: typeof s.step === 'number' ? s.step : 0,
    selected: Array.isArray(s.selected) ? s.selected.filter((x) => typeof x === 'string') : [],
    started: Boolean(s.started),
  };
}
