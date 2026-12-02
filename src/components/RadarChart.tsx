import { useId } from 'react';
import { useTweened } from '../hooks/media';

export interface RadarAxis {
  id: string;
  label: string;
  current: number;
  target: number;
}

interface Props {
  axes: RadarAxis[];
  /** Ось, выделенная в пошаговом режиме. */
  activeId?: string | null;
  /** Показывать значения «5 → 8» под подписями. */
  showValues?: boolean;
  /** Компактный вариант без подписей значений и с крупными шрифтами для малой ширины. */
  compact?: boolean;
  /** Скрыть подписи осей (для декоративных мини-колёс). */
  bare?: boolean;
  /** Подпись для скринридеров; по умолчанию строится из значений. */
  title?: string;
  className?: string;
  animate?: boolean;
}

const R = 100;
const MAX = 10;

function point(i: number, n: number, value: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const r = (R * Math.max(0, Math.min(MAX, value))) / MAX;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

const toPoints = (values: number[]) =>
  values.map((v, i) => point(i, values.length, v).map((c) => c.toFixed(2)).join(',')).join(' ');

/**
 * Колесо года — радиальная диаграмма на чистом SVG.
 * Два контура различимы не только цветом: 2026 — серый пунктир с кольцевыми маркерами,
 * 2027 — красная сплошная линия с ромбовидными маркерами.
 */
export function RadarChart({
  axes,
  activeId = null,
  showValues = true,
  compact = false,
  bare = false,
  title,
  className,
  animate = true,
}: Props) {
  const uid = useId().replace(/:/g, '');
  const n = axes.length;
  const current = useTweened(axes.map((a) => a.current), animate ? 360 : 0);
  const target = useTweened(axes.map((a) => a.target), animate ? 360 : 0);

  const pad = bare ? 8 : compact ? 58 : 66;
  const box = R + pad;
  const label =
    title ??
    `Колесо года. ${axes.map((a) => `${a.label}: 2026 — ${a.current}, 2027 — ${a.target}`).join('; ')}.`;

  return (
    <svg
      className={['radar', compact && 'radar--compact', bare && 'radar--bare', className].filter(Boolean).join(' ')}
      viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <radialGradient id={`g27-${uid}`} cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--red)" stopOpacity="0.06" />
          <stop offset="1" stopColor="var(--red)" stopOpacity="0.22" />
        </radialGradient>
      </defs>

      {/* Сетка: кольца 2/4/6/8/10 */}
      <g className="radar__grid" aria-hidden="true">
        {[2, 4, 6, 8, 10].map((v) => (
          <polygon key={v} points={toPoints(Array(n).fill(v))} className={v === 10 ? 'radar__ring radar__ring--outer' : 'radar__ring'} />
        ))}
        {axes.map((a, i) => {
          const [x, y] = point(i, n, MAX);
          return <line key={a.id} x1="0" y1="0" x2={x} y2={y} className={a.id === activeId ? 'radar__spoke radar__spoke--active' : 'radar__spoke'} />;
        })}
      </g>

      <polygon className="radar__area radar__area--2026" points={toPoints(current)} />
      <polygon className="radar__area radar__area--2027" points={toPoints(target)} fill={`url(#g27-${uid})`} />

      <g aria-hidden="true">
        {current.map((v, i) => {
          const [x, y] = point(i, n, v);
          return <circle key={`c${i}`} cx={x} cy={y} r={bare ? 0 : 3.2} className="radar__dot radar__dot--2026" />;
        })}
        {target.map((v, i) => {
          const [x, y] = point(i, n, v);
          const s = bare ? 0 : 3.6;
          return (
            <rect
              key={`t${i}`}
              x={x - s}
              y={y - s}
              width={s * 2}
              height={s * 2}
              transform={`rotate(45 ${x} ${y})`}
              className="radar__dot radar__dot--2027"
            />
          );
        })}
      </g>

      {!bare && (
        <g className="radar__labels" aria-hidden="true">
          {axes.map((a, i) => {
            const [x, y] = point(i, n, MAX + (compact ? 1.6 : 2.0));
            const anchor = Math.abs(x) < 8 ? 'middle' : x > 0 ? 'start' : 'end';
            const dy = y < -R * 0.8 ? -8 : y > R * 0.5 ? 10 : 0;
            const active = a.id === activeId;
            return (
              <g key={a.id} className={active ? 'radar__label radar__label--active' : 'radar__label'}>
                <text x={x} y={y + dy} textAnchor={anchor} className="radar__name">
                  {a.label}
                </text>
                {showValues && (
                  <text x={x} y={y + dy + (compact ? 15 : 16)} textAnchor={anchor} className="radar__values">
                    <tspan className="radar__v26">{a.current}</tspan>
                    <tspan className="radar__arrow"> → </tspan>
                    <tspan className="radar__v27">{a.target}</tspan>
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export function RadarLegend({ className }: { className?: string }) {
  return (
    <ul className={['legend', className].filter(Boolean).join(' ')}>
      <li className="legend__item">
        <svg width="34" height="12" aria-hidden="true">
          <line x1="2" y1="6" x2="32" y2="6" className="legend__line legend__line--2026" />
          <circle cx="17" cy="6" r="3.2" className="radar__dot radar__dot--2026" />
        </svg>
        Итоги 2026
      </li>
      <li className="legend__item">
        <svg width="34" height="12" aria-hidden="true">
          <line x1="2" y1="6" x2="32" y2="6" className="legend__line legend__line--2027" />
          <rect x="13.4" y="2.4" width="7.2" height="7.2" transform="rotate(45 17 6)" className="radar__dot radar__dot--2027" />
        </svg>
        Цели 2027
      </li>
    </ul>
  );
}
