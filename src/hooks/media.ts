import { useEffect, useRef, useState } from 'react';

export function useMediaQuery(query: string, fallback = false): boolean {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : fallback);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/**
 * Плавно интерполирует массив чисел (для диаграммы). При prefers-reduced-motion — мгновенно.
 */
export function useTweened(target: number[], duration = 320): number[] {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const frame = useRef<number>();
  const key = target.join(',');

  useEffect(() => {
    if (reduced || duration <= 0) {
      fromRef.current = target;
      setValue(target);
      return;
    }
    const from = fromRef.current.length === target.length ? fromRef.current : target;
    const start = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const next = target.map((v, i) => from[i] + (v - from[i]) * ease(t));
      fromRef.current = next;
      setValue(next);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced, duration]);

  return value;
}
