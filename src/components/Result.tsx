import { useEffect, useMemo, useState } from 'react';
import {
  CHECKUP_BY_ID,
  COLLECTION_FEES,
  PRICE_REGION,
  PRICE_REGION_LABEL,
  RESEARCH_BY_ID,
  SPHERE_BY_ID,
} from '../config/catalog';
import { copy, type Assignment } from '../config/experiments';
import { dedupeResearches } from '../domain/dedupe';
import { calculatePrice, formatRub } from '../domain/pricing';
import { pluralize, type RankingResult } from '../domain/ranking';
import { computeStats, formatScore } from '../domain/stats';
import { track } from '../services/analytics';
import type { Action, WheelState } from '../state';
import { toAssessments } from '../state';
import { axesFrom } from './Assessment';
import { MEDICAL_DISCLAIMER } from './Brand';
import { CheckupCard } from './CheckupCard';
import { OrderDialog } from './OrderDialog';
import { RadarChart, RadarLegend } from './RadarChart';
import { ShareDialog } from './ShareDialog';

interface Props {
  state: WheelState;
  dispatch: (a: Action) => void;
  ranking: RankingResult;
  assignment: Assignment;
  onEdit: () => void;
  onRestart: () => void;
}

const studies = (n: number) => pluralize(n, ['исследование', 'исследования', 'исследований']);
const checkupsWord = (n: number) => pluralize(n, ['чекап', 'чекапа', 'чекапов']);

export function Result({ state, dispatch, ranking, assignment, onEdit, onRestart }: Props) {
  const [orderOpen, setOrderOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const stats = useMemo(() => computeStats(toAssessments(state.scores)), [state.scores]);
  const planIds = ranking.plan.map((r) => r.checkupId);

  // Выбор в порядке ранга; выбранные чекапы вне текущего плана (после изменения оценок) отбрасываются.
  const selectedIds = planIds.filter((id) => state.selected.includes(id));
  const selectionDedupe = useMemo(() => dedupeResearches(selectedIds, CHECKUP_BY_ID, RESEARCH_BY_ID), [selectedIds.join()]);
  const selectionPrice = useMemo(
    () => calculatePrice(selectionDedupe.lines, PRICE_REGION, COLLECTION_FEES),
    [selectionDedupe],
  );
  const fullDedupe = useMemo(() => dedupeResearches(planIds, CHECKUP_BY_ID, RESEARCH_BY_ID), [planIds.join()]);
  const fullPrice = useMemo(() => calculatePrice(fullDedupe.lines, PRICE_REGION, COLLECTION_FEES), [fullDedupe]);

  useEffect(() => {
    if (state.selected.length !== selectedIds.length) dispatch({ type: 'select', checkupIds: selectedIds });
  }, [state.selected.length, selectedIds.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    track('wheel_result_view', { plan_size: ranking.plan.length, has_wish: state.wish.trim().length > 0 });
    window.scrollTo({ top: 0 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (checkupId: string, rank: number) => {
    const adding = !state.selected.includes(checkupId);
    dispatch({ type: 'toggle', checkupId });
    track(adding ? 'wheel_checkup_add' : 'wheel_checkup_remove', {
      rank,
      selected_count: selectedIds.length + (adding ? 1 : -1),
    });
  };

  const addFullPlan = () => {
    dispatch({ type: 'select', checkupIds: planIds });
    track('wheel_full_plan_add', {
      plan_size: planIds.length,
      unique_count: fullDedupe.uniqueCount,
      duplicates_removed: fullDedupe.duplicatesRemoved,
    });
    setOrderOpen(true);
  };

  const openOrder = () => setOrderOpen(true);

  const savePlan = () => {
    track('wheel_save', { method: 'print' });
    window.print();
  };

  const axes = axesFrom(state);
  const hasPlan = ranking.plan.length > 0;
  const hasSelection = selectedIds.length > 0;
  const shown = hasSelection ? { d: selectionDedupe, p: selectionPrice } : { d: fullDedupe, p: fullPrice };
  const extended = assignment.cards === 'B';
  const finalCta = copy(assignment, 'final_cta');
  const viralCta = copy(assignment, 'viral');

  return (
    <div className={`result${hasPlan ? ' result--with-bar' : ''}`}>
      <section className="result-hero" aria-labelledby="result-title">
        <div className="container">
          <p className="result-hero__kicker">{copy(assignment, 'result')}</p>
          <h1 id="result-title" className="result-hero__title">
            Ваш план на 2027 год
          </h1>
          <p className="result-hero__lead">
            {hasPlan
              ? 'Мы собрали подборку исследований с учётом направлений, которым вы хотите уделить больше внимания в новом году.'
              : 'Вы не планируете роста ни в одной сфере — и это тоже план. Сохраните колесо года, а исследования выберите, только если они вам действительно нужны.'}
          </p>
        </div>
      </section>

      <div className="container result__grid">
        <aside className="result__aside" aria-label="Итоги колеса года">
          <div className="result__sticky">
            <figure className="wheel-card">
              <RadarChart axes={axes} />
              <figcaption>
                <RadarLegend />
              </figcaption>
            </figure>

            <dl className="stats">
              <div>
                <dt>Средняя оценка 2026</dt>
                <dd>{formatScore(stats.average2026)}</dd>
              </div>
              <div>
                <dt>Цель на 2027</dt>
                <dd className="stats__accent">{formatScore(stats.average2027)}</dd>
              </div>
              <div>
                <dt>Средний прирост</dt>
                <dd>
                  {stats.averageDelta > 0 ? '+' : stats.averageDelta < 0 ? '−' : ''}
                  {formatScore(Math.abs(stats.averageDelta))}
                </dd>
              </div>
              <div>
                <dt>Сфер развития</dt>
                <dd>
                  {stats.growthCount} из {axes.length}
                </dd>
              </div>
            </dl>
            <p className="stats__note">Средние — это ваша самооценка, а не медицинский показатель.</p>

            {state.wish.trim() && (
              <blockquote className="wish-quote">
                <p className="wish-quote__label">Главное желание на 2027</p>
                <p className="wish-quote__text">«{state.wish.trim()}»</p>
                <p className="wish-quote__note">Видно только вам</p>
              </blockquote>
            )}

            {(ranking.keep.length > 0 || ranking.lowered.length > 0) && (
              <div className="unchanged">
                {ranking.keep.length > 0 && (
                  <section>
                    <h2>Сохранить достигнутое</h2>
                    <ul>
                      {ranking.keep.map((r) => (
                        <li key={r.sphereId}>
                          <span>{SPHERE_BY_ID.get(r.sphereId)!.name}</span>
                          <span className="unchanged__score">{r.currentScore} → {r.targetScore}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {ranking.lowered.length > 0 && (
                  <section>
                    <h2>Изменение приоритетов</h2>
                    <ul>
                      {ranking.lowered.map((r) => (
                        <li key={r.sphereId}>
                          <span>{SPHERE_BY_ID.get(r.sphereId)!.name}</span>
                          <span className="unchanged__score">{r.currentScore} → {r.targetScore}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <p className="unchanged__note">Для этих сфер чекапы не добавляются автоматически.</p>
              </div>
            )}

            <div className="result__tools">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onEdit}>
                Изменить оценки
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShareOpen(true)}>
                {viralCta}
              </button>
              {hasPlan && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={savePlan}>
                  Сохранить мой план
                </button>
              )}
            </div>
          </div>
        </aside>

        <div className="result__main">
          {hasPlan ? (
            <>
              <div className="dedupe-note">
                <p className="dedupe-note__title">
                  Весь план: {fullDedupe.uniqueCount} {studies(fullDedupe.uniqueCount)}
                  {fullDedupe.duplicatesRemoved > 0 && ` вместо ${fullDedupe.totalBeforeDedupe}`}
                </p>
                {fullDedupe.duplicatesRemoved > 0 && (
                  <p>Мы исключили повторяющиеся исследования, чтобы вам не пришлось сдавать их дважды.</p>
                )}
              </div>

              <ol className="checkups" aria-label="Чекапы по приоритету">
                {ranking.plan.map((rec) => (
                  <li key={rec.checkupId}>
                    <CheckupCard
                      rec={rec}
                      extended={extended}
                      selected={selectedIds.includes(rec.checkupId)}
                      onToggle={() => toggle(rec.checkupId, rec.rank!)}
                      onOpenDetails={() => track('wheel_checkup_view', { rank: rec.rank! })}
                    />
                  </li>
                ))}
              </ol>

              <section className="plan-summary" aria-labelledby="plan-summary-title">
                <h2 id="plan-summary-title">{hasSelection ? 'Ваш выбор' : 'Весь персональный план'}</h2>
                <dl className="plan-summary__nums">
                  <div>
                    <dt>{hasSelection ? 'Выбрано' : 'В плане'}</dt>
                    <dd>
                      {hasSelection ? selectedIds.length : planIds.length}{' '}
                      {checkupsWord(hasSelection ? selectedIds.length : planIds.length)}
                    </dd>
                  </div>
                  <div>
                    <dt>Уникальных исследований</dt>
                    <dd>{shown.d.uniqueCount}</dd>
                  </div>
                  <div>
                    <dt>Повторов исключено</dt>
                    <dd>{shown.d.duplicatesRemoved}</dd>
                  </div>
                  <div>
                    <dt>Стоимость</dt>
                    <dd>{formatRub(shown.p.total)}</dd>
                  </div>
                </dl>
                <PriceNotes price={shown.p} />
                <div className="plan-summary__actions">
                  {hasSelection ? (
                    <>
                      <button type="button" className="btn btn--primary btn--lg" onClick={openOrder}>
                        Оформить заявку
                      </button>
                      {selectedIds.length < planIds.length && (
                        <button type="button" className="btn btn--ghost btn--lg" onClick={addFullPlan}>
                          {finalCta}
                        </button>
                      )}
                    </>
                  ) : (
                    <button type="button" className="btn btn--primary btn--lg" onClick={addFullPlan}>
                      {finalCta}
                    </button>
                  )}
                </div>
              </section>
            </>
          ) : (
            <section className="empty-plan">
              <h2>Сохраните то, что уже получилось</h2>
              <p>
                Во всех сферах вы планируете оставить текущий уровень или снизить приоритет. Персональный план
                исследований в этом случае не формируется — мы не будем предлагать анализы без повода.
              </p>
              <div className="empty-plan__actions">
                <button type="button" className="btn btn--primary" onClick={() => setShareOpen(true)}>
                  Сохранить колесо года
                </button>
                <button type="button" className="btn btn--ghost" onClick={onEdit}>
                  Изменить оценки
                </button>
              </div>
              <p className="empty-plan__link">
                Если хотите пройти плановую проверку, загляните в{' '}
                <a href="https://dnkom.ru/analizy-i-tseny/po-tipu/" target="_blank" rel="noopener noreferrer">
                  каталог исследований ДНКОМ
                </a>
                .
              </p>
            </section>
          )}

          <p className="disclaimer">{MEDICAL_DISCLAIMER}</p>
          <p className="restart">
            <button type="button" className="link-button" onClick={onRestart}>
              Пройти заново
            </button>
          </p>
        </div>
      </div>

      {hasPlan && (
        <div className="plan-bar" role="region" aria-label="Итог заявки">
          <div className="container plan-bar__inner">
            <p className="plan-bar__info" aria-live="polite">
              {hasSelection ? (
                <>
                  <span className="plan-bar__main">
                    {shown.d.uniqueCount} {studies(shown.d.uniqueCount)} · {formatRub(shown.p.total)}
                  </span>
                  <span className="plan-bar__sub">
                    {selectedIds.length} {checkupsWord(selectedIds.length)}
                    {shown.d.duplicatesRemoved > 0 && `, без ${shown.d.duplicatesRemoved} повторов`}
                  </span>
                </>
              ) : (
                <>
                  <span className="plan-bar__main">
                    Весь план: {fullDedupe.uniqueCount} {studies(fullDedupe.uniqueCount)}
                  </span>
                  <span className="plan-bar__sub">{formatRub(fullPrice.total)} с взятием крови</span>
                </>
              )}
            </p>
            <button type="button" className="btn btn--primary" onClick={hasSelection ? openOrder : addFullPlan}>
              {hasSelection ? 'Оформить заявку' : finalCta}
            </button>
          </div>
        </div>
      )}

      <PrintPlan state={state} ranking={ranking} />

      <OrderDialog
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        dedupe={hasSelection ? selectionDedupe : fullDedupe}
        price={hasSelection ? selectionPrice : fullPrice}
        checkupCount={hasSelection ? selectedIds.length : planIds.length}
      />
      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={viralCta}
        wish={state.wish}
        axes={axes.map((a) => ({ label: a.label, current: a.current, target: a.target }))}
      />
    </div>
  );
}

function PriceNotes({ price }: { price: ReturnType<typeof calculatePrice> }) {
  return (
    <ul className="price-notes">
      {price.fees.map(({ fee, amount }) => (
        <li key={fee.biomaterial}>
          Включая «{fee.name.toLowerCase()}»{amount !== null ? ` — ${formatRub(amount)}` : ''}, один раз за визит.
        </li>
      ))}
      {price.unpriced.length > 0 && (
        <li>
          Без учёта: {price.unpriced.map((r) => r.shortName).join(', ')} — цена уточняется.
        </li>
      )}
      {price.unavailable.length > 0 && (
        <li>Недоступно в регионе «{PRICE_REGION_LABEL}»: {price.unavailable.map((r) => r.shortName).join(', ')}.</li>
      )}
      <li>Цены для региона «{PRICE_REGION_LABEL}», без акций. Повторы не оплачиваются — это не скидка, а один анализ вместо двух.</li>
    </ul>
  );
}

/** Версия для печати / сохранения в PDF: только для пользователя, без отправки куда-либо. */
function PrintPlan({ state, ranking }: { state: WheelState; ranking: RankingResult }) {
  const d = dedupeResearches(ranking.plan.map((r) => r.checkupId), CHECKUP_BY_ID, RESEARCH_BY_ID);
  return (
    <section className="print-only" aria-hidden="true">
      <h2>Мой план на 2027 год — ДНКОМ</h2>
      {state.wish.trim() && <p>Главное желание: «{state.wish.trim()}»</p>}
      <ol>
        {ranking.plan.map((r) => (
          <li key={r.checkupId}>
            {SPHERE_BY_ID.get(r.sphereId)!.name} ({r.currentScore} → {r.targetScore}): чекап «
            {CHECKUP_BY_ID.get(r.checkupId)!.name}»
          </li>
        ))}
      </ol>
      <h3>Исследования без повторов ({d.uniqueCount})</h3>
      <ul>
        {d.lines.map(({ research }) => (
          <li key={research.id}>
            {research.code ? `${research.code} — ` : ''}
            {research.name}
          </li>
        ))}
      </ul>
      <p>{MEDICAL_DISCLAIMER}</p>
    </section>
  );
}
