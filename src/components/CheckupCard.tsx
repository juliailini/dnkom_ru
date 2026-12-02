import { useId, useState } from 'react';
import { CHECKUP_BY_ID, RESEARCH_BY_ID, SPHERE_BY_ID } from '../config/catalog';
import { formatRub } from '../domain/pricing';
import { PRIORITY_LABELS, formatPoints, formatRelativeGrowth, pluralize } from '../domain/ranking';
import type { Recommendation, Research } from '../domain/types';

interface Props {
  rec: Recommendation;
  selected: boolean;
  extended: boolean;
  onToggle: () => void;
  onOpenDetails: () => void;
}

export function checkupResearches(checkupId: string): Research[] {
  const c = CHECKUP_BY_ID.get(checkupId);
  return (c?.researchIds ?? []).map((id) => RESEARCH_BY_ID.get(id)).filter((r): r is Research => Boolean(r));
}

export function CheckupCard({ rec, selected, extended, onToggle, onOpenDetails }: Props) {
  const checkup = CHECKUP_BY_ID.get(rec.checkupId)!;
  const sphere = SPHERE_BY_ID.get(rec.sphereId)!;
  const items = checkupResearches(checkup.id);
  const priced = items.filter((r) => r.price !== null);
  const sum = priced.reduce((s, r) => s + (r.price ?? 0), 0);
  const unpricedCount = items.length - priced.length;
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const titleId = `${detailsId}-title`;
  const visible = extended ? items : items.slice(0, 3);
  const hidden = items.length - visible.length;

  const toggleDetails = () => {
    if (!open) onOpenDetails();
    setOpen(!open);
  };

  return (
    <article
      className={`checkup checkup--${rec.priority}${selected ? ' is-selected' : ''}`}
      aria-labelledby={titleId}
      data-checkup={checkup.id}
    >
      <header className="checkup__head">
        <span className="checkup__rank" aria-label={`Место ${rec.rank}`}>
          {rec.rank}
        </span>
        <div className="checkup__sphere">
          <p className="checkup__sphere-name">{sphere.name}</p>
          <p className="checkup__scores">
            <span className="v26">{rec.currentScore}</span>
            <span aria-hidden="true"> → </span>
            <span className="visually-hidden"> в 2026, цель </span>
            <span className="v27">{rec.targetScore}</span>
            <span className="visually-hidden"> в 2027</span>
          </p>
        </div>
        <p className="checkup__priority">
          <span className="checkup__priority-name">{PRIORITY_LABELS[rec.priority]}</span>
          <span className="checkup__points">
            {formatPoints(rec.delta)}
            <span className="checkup__rel"> ({formatRelativeGrowth(rec.relativeGrowth)})</span>
          </span>
        </p>
      </header>

      <h3 className="checkup__title" id={titleId}>
        Чекап «{checkup.name}»
      </h3>
      <p className="checkup__desc">{checkup.description}</p>

      <div className="checkup__composition">
        <p className="checkup__count">
          {items.length} {pluralize(items.length, ['исследование', 'исследования', 'исследований'])}
        </p>
        <ul className="checkup__list">
          {visible.map((r) => (
            <li key={r.id}>{r.shortName}</li>
          ))}
          {hidden > 0 && <li className="checkup__more">и ещё {hidden}</li>}
        </ul>
      </div>

      <footer className="checkup__foot">
        <p className="checkup__price">
          {sum > 0 ? formatRub(sum) : 'Цена уточняется'}
          {unpricedCount > 0 && sum > 0 && (
            <span className="checkup__price-note">
              {' '}
              + {unpricedCount} {pluralize(unpricedCount, ['исследование', 'исследования', 'исследований'])} с ценой
              по запросу
            </span>
          )}
        </p>
        <div className="checkup__actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={toggleDetails}
          >
            {open ? 'Свернуть' : 'Подробнее'}
          </button>
          <button
            type="button"
            className={`btn btn--sm ${selected ? 'btn--selected' : 'btn--primary'}`}
            aria-pressed={selected}
            onClick={onToggle}
          >
            {selected ? 'В заявке' : 'В заявку'}
            <span className="visually-hidden">: чекап «{checkup.name}»</span>
          </button>
        </div>
      </footer>

      <div id={detailsId} className="checkup__details" hidden={!open}>
        {open && <CheckupDetails checkupId={checkup.id} />}
      </div>
    </article>
  );
}

function CheckupDetails({ checkupId }: { checkupId: string }) {
  const c = CHECKUP_BY_ID.get(checkupId)!;
  const items = checkupResearches(checkupId);
  return (
    <div className="details">
      <section>
        <h4>Для чего</h4>
        <p>{c.purpose}</p>
      </section>
      <section>
        <h4>Какие показатели оцениваются</h4>
        <ul className="details__researches">
          {items.map((r) => (
            <li key={r.id}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                {r.name}
              </a>
              <span className="details__meta">
                {r.code ? `код ${r.code}` : 'код уточняется'} · {r.price !== null ? formatRub(r.price) : 'цена по запросу'}
              </span>
              <span className="details__measures">{r.measures}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4>Кому может быть полезен</h4>
        <ul>
          {c.whoFor.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section>
        <h4>Ограничения</h4>
        <ul>
          {c.limitations.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section>
        <h4>Подготовка</h4>
        {c.preparation.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </section>
      <p className="details__disclaimer">{c.medicalDisclaimer}</p>
    </div>
  );
}
