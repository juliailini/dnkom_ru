import { useId } from 'react';
import { WISH_MAX } from '../state';

const EXAMPLES = [
  'Пробежать первый полумарафон',
  'Больше путешествовать',
  'Выйти на новый уровень дохода',
  'Проводить больше времени с семьёй',
  'Научиться лучше отдыхать',
  'Начать заниматься спортом',
];

export function WishField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="wish">
      <label className="wish__label" htmlFor={id}>
        Какое главное желание вы хотите осуществить в 2027 году?
      </label>
      <p className="wish__hint" id={hintId}>
        Необязательно. Желание останется только в этой вкладке и не влияет на подборку исследований.
      </p>
      <textarea
        id={id}
        className="wish__input"
        rows={3}
        maxLength={WISH_MAX}
        value={value}
        placeholder="Например, пробежать первый полумарафон"
        aria-describedby={hintId}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="wish__footer">
        <ul className="wish__examples" aria-label="Примеры желаний">
          {EXAMPLES.map((ex) => (
            <li key={ex}>
              <button type="button" className="chip" onClick={() => onChange(ex)}>
                {ex}
              </button>
            </li>
          ))}
        </ul>
        <span className="wish__count" aria-live="polite">
          {value.length} / {WISH_MAX}
        </span>
      </div>
    </div>
  );
}
