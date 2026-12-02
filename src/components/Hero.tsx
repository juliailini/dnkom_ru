import { useEffect, useState } from 'react';
import { RadarChart } from './RadarChart';
import { useReducedMotion } from '../hooks/media';

const DEMO_2026 = [6, 5, 7, 4, 3, 4, 5];
const DEMO_2027 = [9, 8, 8, 7, 7, 8, 8];

/** «2027», в котором ноль — живое колесо года. Единственный «большой» анимационный момент. */
export function YearMark({ size = 'lg' }: { size?: 'lg' | 'md' }) {
  const reduced = useReducedMotion();
  const [grown, setGrown] = useState(reduced);
  useEffect(() => {
    if (reduced) return setGrown(true);
    const t = window.setTimeout(() => setGrown(true), 500);
    return () => window.clearTimeout(t);
  }, [reduced]);
  const axes = DEMO_2026.map((v, i) => ({ id: String(i), label: '', current: v, target: grown ? DEMO_2027[i] : v }));
  return (
    <div className={`yearmark yearmark--${size}`} aria-hidden="true">
      <span className="yearmark__digit">2</span>
      <span className="yearmark__wheel">
        <RadarChart axes={axes} bare showValues={false} title="" />
      </span>
      <span className="yearmark__digit">2</span>
      <span className="yearmark__digit">7</span>
    </div>
  );
}

interface HeroProps {
  headline: string;
  cta: string;
  onStart: () => void;
  compact?: boolean;
}

export function Hero({ headline, cta, onStart, compact = false }: HeroProps) {
  return (
    <section className={`hero${compact ? ' hero--compact' : ''}`} aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__text">
          <p className="hero__kicker">{headline}</p>
          <h1 id="hero-title" className="hero__title">
            Колесо года: итоги 2026 и&nbsp;планы на&nbsp;2027
          </h1>
          <p className="hero__lead">
            Оцените, насколько вы довольны каждой сферой жизни в уходящем году, и определите, какой хотите видеть её в
            следующем.
          </p>
          <ul className="facts">
            <li>Около двух минут</li>
            <li>Без регистрации</li>
            <li>Результат сразу</li>
            <li>Исследования выбираете вы сами</li>
          </ul>
          <div className="hero__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={onStart}>
              {cta}
            </button>
            <p className="hero__slogan">Большие планы начинаются с&nbsp;заботы о&nbsp;себе</p>
          </div>
        </div>
        <div className="hero__visual">
          <YearMark />
        </div>
      </div>
    </section>
  );
}
