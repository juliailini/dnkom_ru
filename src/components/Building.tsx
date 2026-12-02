import { useEffect, useState } from 'react';
import { useReducedMotion } from '../hooks/media';

const STEPS = ['Сравниваем 2026 и 2027', 'Расставляем приоритеты', 'Убираем повторы исследований'];

/** Короткая (≈1,2 с) анимация построения плана; при reduced motion — мгновенный переход. */
export function Building({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduced) {
      onDone();
      return;
    }
    const timers = STEPS.map((_, i) => window.setTimeout(() => setStep(i + 1), 320 * (i + 1)));
    const done = window.setTimeout(onDone, 1150);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(done);
    };
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="building" aria-live="polite" aria-busy="true">
      <div className="building__wheel" aria-hidden="true">
        <span />
      </div>
      <h1 className="building__title">Собираем ваш план</h1>
      <ol className="building__steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? 'is-done' : undefined}>
            {s}
          </li>
        ))}
      </ol>
    </section>
  );
}
