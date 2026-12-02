import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ACTIVE_SPHERES, SPHERES } from './config/catalog';
import { assignVariants, copy, EXPERIMENTS } from './config/experiments';
import { rankAssessments } from './domain/ranking';
import { useMediaQuery } from './hooks/media';
import { setGlobalParams, track, trackOnce } from './services/analytics';
import { clearSession, loadSession, saveSession } from './services/storage';
import { hydrate, initialState, reducer, toAssessments, type Action } from './state';
import { AssessmentAll } from './components/Assessment';
import { SiteFooter, SiteHeader } from './components/Brand';
import { Building } from './components/Building';
import { Hero } from './components/Hero';
import { Result } from './components/Result';
import { StepWizard } from './components/StepWizard';

export function App() {
  const [{ assignment, explicit }] = useState(() => assignVariants());
  const [state, rawDispatch] = useReducer(reducer, undefined, () => hydrate(loadSession()) ?? initialState());
  const isMobile = useMediaQuery('(max-width: 767px)');
  const stacked = useMediaQuery('(max-width: 1023px)');

  const mechanic: 'all' | 'steps' = explicit.mechanic
    ? (EXPERIMENTS.mechanic[explicit.mechanic] as 'all' | 'steps')
    : isMobile
      ? 'steps'
      : 'all';

  useEffect(() => {
    setGlobalParams({
      ab_headline: assignment.headline,
      ab_cta: assignment.cta,
      ab_mechanic: explicit.mechanic ?? 'auto',
      ab_result: assignment.result,
      ab_cards: assignment.cards,
      ab_final_cta: assignment.final_cta,
      ab_viral: assignment.viral,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => saveSession(state), [state]);

  // События аналитики, связанные с прохождением
  const dispatch = useCallback(
    (action: Action) => {
      if (action.type === 'set-score' || action.type === 'start') trackOnce('start', 'wheel_start', { mechanic });
      rawDispatch(action);
    },
    [mechanic],
  );

  const prevConfirmed = useRef(state.confirmed);
  useEffect(() => {
    const added = state.confirmed.filter((id) => !prevConfirmed.current.includes(id));
    for (const id of added) {
      const step = ACTIVE_SPHERES.findIndex((s) => s.id === id) + 1;
      track('wheel_sphere_complete', { step, mechanic });
    }
    prevConfirmed.current = state.confirmed;
  }, [state.confirmed, mechanic]);

  const ranking = useMemo(() => rankAssessments(toAssessments(state.scores), SPHERES), [state.scores]);

  const start = () => {
    dispatch({ type: 'start' });
    if (mechanic === 'all') {
      requestAnimationFrame(() => {
        const el = document.getElementById('assess');
        el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        el?.querySelector<HTMLInputElement>('input[type="range"]')?.focus({ preventScroll: true });
      });
    }
  };

  const build = () => {
    track('wheel_complete', { mechanic, has_wish: state.wish.trim().length > 0, plan_size: ranking.plan.length });
    dispatch({ type: 'goto', screen: 'building' });
  };

  const submitAll = () => {
    const pending = ACTIVE_SPHERES.filter((s) => !state.confirmed.includes(s.id));
    if (pending.length > 0) {
      document.querySelector<HTMLElement>('.assess__submit .notice button')?.focus();
      return;
    }
    build();
  };

  const submitSteps = () => {
    dispatch({ type: 'confirm', sphereIds: ACTIVE_SPHERES.map((s) => s.id) });
    build();
  };

  const edit = () => {
    dispatch({ type: 'step', step: 0 });
    dispatch({ type: 'goto', screen: 'assess' });
    if (mechanic === 'all') requestAnimationFrame(() => document.getElementById('assess')?.scrollIntoView());
  };

  const restart = () => {
    track('wheel_restart');
    clearSession();
    rawDispatch({ type: 'restart' });
    window.scrollTo({ top: 0 });
  };

  const screen = state.screen;
  let content: JSX.Element;

  if (screen === 'building') {
    content = <Building onDone={() => dispatch({ type: 'goto', screen: 'result' })} />;
  } else if (screen === 'result') {
    content = (
      <Result
        state={state}
        dispatch={dispatch}
        ranking={ranking}
        assignment={assignment}
        onEdit={edit}
        onRestart={restart}
      />
    );
  } else if (mechanic === 'steps' && screen !== 'intro') {
    content = (
      <StepWizard
        state={state}
        dispatch={dispatch}
        onNextSphere={(i) => dispatch({ type: 'confirm', sphereIds: [ACTIVE_SPHERES[i].id] })}
        onSubmit={submitSteps}
      />
    );
  } else if (mechanic === 'steps') {
    content = <Hero headline={copy(assignment, 'headline')} cta={copy(assignment, 'cta')} onStart={start} />;
  } else {
    content = (
      <>
        <Hero headline={copy(assignment, 'headline')} cta={copy(assignment, 'cta')} onStart={start} compact />
        <AssessmentAll state={state} dispatch={dispatch} onSubmit={submitAll} stacked={stacked} />
      </>
    );
  }

  const inWizard = mechanic === 'steps' && (screen === 'assess' || screen === 'wish');

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к содержанию
      </a>
      <SiteHeader />
      <main id="main" className={inWizard ? 'main main--wizard' : 'main'}>
        {content}
      </main>
      {!inWizard && screen !== 'building' && <SiteFooter />}
    </>
  );
}
