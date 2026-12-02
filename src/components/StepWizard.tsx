import { useEffect, useRef } from 'react';
import { ACTIVE_SPHERES } from '../config/catalog';
import type { Action, WheelState } from '../state';
import { axesFrom } from './Assessment';
import { DeltaBadge } from './DeltaBadge';
import { RadarChart, RadarLegend } from './RadarChart';
import { ScoreSlider } from './ScoreSlider';
import { WishField } from './WishField';

interface Props {
  state: WheelState;
  dispatch: (a: Action) => void;
  onNextSphere: (index: number) => void;
  onSubmit: () => void;
}

/** Пошаговый мобильный сценарий: одна сфера на экран + прогресс «1 из 7». */
export function StepWizard({ state, dispatch, onNextSphere, onSubmit }: Props) {
  const total = ACTIVE_SPHERES.length;
  const isWish = state.screen === 'wish';
  const index = state.step;
  const sphere = ACTIVE_SPHERES[index];
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [index, isWish]);

  const next = () => {
    onNextSphere(index);
    if (index < total - 1) dispatch({ type: 'step', step: index + 1 });
    else dispatch({ type: 'goto', screen: 'wish' });
  };
  const back = () => {
    if (isWish) dispatch({ type: 'goto', screen: 'assess' });
    else if (index > 0) dispatch({ type: 'step', step: index - 1 });
    else dispatch({ type: 'goto', screen: 'intro' });
  };

  const { current, target } = state.scores[sphere.id];
  const set = (field: 'current' | 'target') => (value: number) =>
    dispatch({ type: 'set-score', sphereId: sphere.id, field, value });

  return (
    <section className="wizard" aria-labelledby="wizard-title">
      <div className="container">
        <div className="wizard__progress">
          <p className="wizard__count">{isWish ? 'Последний шаг' : `Сфера ${index + 1} из ${total}`}</p>
          <ol className="wizard__bar" aria-hidden="true">
            {ACTIVE_SPHERES.map((s, i) => (
              <li
                key={s.id}
                className={
                  isWish || i < index ? 'is-done' : i === index ? 'is-current' : undefined
                }
              />
            ))}
          </ol>
        </div>

        <figure className="wizard__wheel">
          <RadarChart axes={axesFrom(state)} activeId={isWish ? null : sphere.id} compact showValues={false} />
          <figcaption>
            <RadarLegend className="legend--small" />
          </figcaption>
        </figure>

        {isWish ? (
          <div className="wizard__card">
            <h2 id="wizard-title" ref={headingRef} tabIndex={-1} className="wizard__title">
              Ваше желание на 2027
            </h2>
            <WishField value={state.wish} onChange={(v) => dispatch({ type: 'wish', value: v })} />
          </div>
        ) : (
          <div className="wizard__card" key={sphere.id}>
            <h2 id="wizard-title" ref={headingRef} tabIndex={-1} className="wizard__title">
              {sphere.name}
            </h2>
            <p className="wizard__desc">{sphere.description}</p>
            <ScoreSlider
              year={2026}
              value={current}
              onChange={set('current')}
              ariaLabel={`${sphere.name}: итоги 2026 года`}
              label="Как прошёл 2026 год?"
            />
            <ScoreSlider
              year={2027}
              value={target}
              onChange={set('target')}
              ariaLabel={`${sphere.name}: цель на 2027 год`}
              label="Какой результат хотите в 2027 году?"
            />
            <DeltaBadge delta={target - current} verbose />
          </div>
        )}
      </div>

      <div className="wizard__nav">
        <div className="container wizard__nav-inner">
          <button type="button" className="btn btn--ghost" onClick={back}>
            Назад
          </button>
          {isWish ? (
            <button type="button" className="btn btn--primary" onClick={onSubmit}>
              Получить мой план на 2027 год
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={next}>
              {index < total - 1 ? 'Дальше' : 'К желанию на 2027'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
