import { ACTIVE_SPHERES } from '../config/catalog';
import type { SphereId } from '../domain/types';
import type { Action, WheelState } from '../state';
import { DeltaBadge } from './DeltaBadge';
import { RadarChart, RadarLegend } from './RadarChart';
import { ScoreSlider } from './ScoreSlider';
import { WishField } from './WishField';

export function axesFrom(state: WheelState) {
  return ACTIVE_SPHERES.map((s) => ({
    id: s.id,
    label: s.shortName,
    current: state.scores[s.id].current,
    target: state.scores[s.id].target,
  }));
}

interface Props {
  state: WheelState;
  dispatch: (a: Action) => void;
  onSubmit: () => void;
  stacked: boolean;
}

/** Режим «все сферы на одном экране»: десктоп — две колонки, планшет/телефон — карточки. */
export function AssessmentAll({ state, dispatch, onSubmit, stacked }: Props) {
  const pending = ACTIVE_SPHERES.filter((s) => !state.confirmed.includes(s.id));
  const confirmAll = () => dispatch({ type: 'confirm', sphereIds: pending.map((s) => s.id) });

  return (
    <section className="assess" id="assess" aria-labelledby="assess-title">
      <div className="container assess__grid">
        <div className="assess__aside">
          <div className="assess__sticky">
            <figure className="wheel-card">
              <RadarChart axes={axesFrom(state)} compact={stacked} />
              <figcaption>
                <RadarLegend />
              </figcaption>
            </figure>
            {!stacked && <WishField value={state.wish} onChange={(v) => dispatch({ type: 'wish', value: v })} />}
          </div>
        </div>

        <div className="assess__main">
          <h2 id="assess-title" className="section-title">
            Оцените 7 сфер жизни
          </h2>
          <p className="section-lead">
            0 — совсем не довольны, 10 — полностью довольны. Цель на 2027 год может быть выше, такой же или ниже —
            решать вам.
          </p>

          <div className="score-table" role="group" aria-label="Оценки сфер жизни">
            <div className="score-table__head" aria-hidden="true">
              <span>Сфера</span>
              <span className="score-table__year score-table__year--2026">Итоги 2026</span>
              <span className="score-table__year score-table__year--2027">Цели 2027</span>
              <span>Рост</span>
            </div>
            {ACTIVE_SPHERES.map((s) => (
              <SphereRow key={s.id} sphereId={s.id} state={state} dispatch={dispatch} stacked={stacked} />
            ))}
          </div>

          {stacked && (
            <div className="assess__wish">
              <WishField value={state.wish} onChange={(v) => dispatch({ type: 'wish', value: v })} />
            </div>
          )}

          <div className="assess__submit">
            {pending.length > 0 && (
              <div className="notice" role="status">
                <p>
                  {pending.length === ACTIVE_SPHERES.length
                    ? 'Сейчас у всех сфер стоят примерные оценки 5 и 5. Подвиньте ползунки или подтвердите значения.'
                    : `Не подтверждены: ${pending.map((s) => s.name).join(', ')}.`}
                </p>
                <button type="button" className="btn btn--ghost btn--sm" onClick={confirmAll}>
                  Оставить эти оценки
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn--primary btn--lg btn--block-mobile"
              onClick={onSubmit}
              aria-disabled={pending.length > 0}
            >
              Получить мой план на 2027 год
            </button>
            <p className="assess__progress" aria-live="polite">
              Подтверждено {ACTIVE_SPHERES.length - pending.length} из {ACTIVE_SPHERES.length}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SphereRow({
  sphereId,
  state,
  dispatch,
  stacked,
}: {
  sphereId: SphereId;
  state: WheelState;
  dispatch: (a: Action) => void;
  stacked: boolean;
}) {
  const sphere = ACTIVE_SPHERES.find((s) => s.id === sphereId)!;
  const { current, target } = state.scores[sphereId];
  const pending = !state.confirmed.includes(sphereId);
  const set = (field: 'current' | 'target') => (value: number) =>
    dispatch({ type: 'set-score', sphereId, field, value });

  return (
    <div className={`score-row${pending ? ' score-row--pending' : ''}`} data-sphere={sphereId}>
      <div className="score-row__name">
        <h3>{sphere.name}</h3>
        <p>{sphere.description}</p>
      </div>
      <ScoreSlider
        year={2026}
        value={current}
        onChange={set('current')}
        ariaLabel={`${sphere.name}: итоги 2026 года`}
        label={stacked ? 'Как прошёл 2026 год?' : undefined}
        pending={pending}
      />
      <ScoreSlider
        year={2027}
        value={target}
        onChange={set('target')}
        ariaLabel={`${sphere.name}: цель на 2027 год`}
        label={stacked ? 'Какой результат хотите в 2027 году?' : undefined}
        pending={pending}
      />
      <div className="score-row__delta">
        <DeltaBadge delta={target - current} pending={pending} verbose={stacked} />
        {pending && (
          <button
            type="button"
            className="link-button score-row__confirm"
            onClick={() => dispatch({ type: 'confirm', sphereIds: [sphereId] })}
          >
            Подтвердить<span className="visually-hidden"> оценки: {sphere.name}</span>
          </button>
        )}
      </div>
    </div>
  );
}
