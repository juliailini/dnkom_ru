import { useId } from 'react';
import { SCORE_MAX, SCORE_MIN } from '../domain/ranking';

interface Props {
  year: 2026 | 2027;
  value: number;
  onChange: (value: number) => void;
  /** Подпись для скринридера, например «Здоровье и тело, итоги 2026». */
  ariaLabel: string;
  /** Видимая подпись над ползунком (в мобильном сценарии). */
  label?: string;
  pending?: boolean;
}

const word = (v: number) => `${v} из 10`;

export function ScoreSlider({ year, value, onChange, ariaLabel, label, pending = false }: Props) {
  const id = useId();
  const pct = ((value - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 100;
  return (
    <div className={`slider slider--${year}${pending ? ' slider--pending' : ''}`}>
      {label && (
        <label className="slider__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="slider__row">
        <input
          id={id}
          className="slider__input"
          type="range"
          min={SCORE_MIN}
          max={SCORE_MAX}
          step={1}
          value={value}
          aria-label={label ? undefined : ariaLabel}
          aria-valuetext={word(value)}
          style={{ ['--pct' as string]: `${pct}%` }}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <output className="slider__value" htmlFor={id} aria-hidden="true">
          {value}
        </output>
      </div>
    </div>
  );
}
