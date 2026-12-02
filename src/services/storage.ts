/**
 * Сохранение состояния прохождения только в рамках текущей вкладки (sessionStorage).
 * Оценки и текст желания не уходят на сервер и не сохраняются между сессиями.
 * Любая ошибка доступа к хранилищу (приватный режим, запрет cookies) не ломает сценарий.
 */
const KEY = 'dnkom-wheel-2027:v1';

export function loadSession<T>(): T | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveSession<T>(value: T): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* хранилище недоступно — работаем без сохранения */
  }
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
