/** Шапка спецпроекта. Логотип ДНКОМ подставляется из брендбука при размещении. */
export function SiteHeader({ onHome }: { onHome?: () => void }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a className="brand" href="https://dnkom.ru/" aria-label="ДНКОМ — на главную сайта">
          <span className="brand__word">ДНКОМ</span>
          <span className="brand__sub">лаборатория</span>
        </a>
        {onHome && (
          <button type="button" className="link-button site-header__restart" onClick={onHome}>
            Колесо года 2027
          </button>
        )}
      </div>
    </header>
  );
}

export const MEDICAL_DISCLAIMER =
  'Подборка носит информационный характер и не является медицинским назначением. ' +
  'Необходимость проведения лабораторных исследований определяется индивидуально с учётом ' +
  'состояния здоровья и рекомендаций специалиста.';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p className="site-footer__warning">Имеются противопоказания. Необходима консультация специалиста.</p>
        <p>
          Колесо года — инструмент самооценки, а не диагностика: по оценкам сфер жизни нельзя выявить заболевания.
          Средние баллы не являются медицинским показателем.
        </p>
        <p>
          Оценки и желание хранятся только в этой вкладке браузера и не передаются в ДНКОМ, пока вы сами не оформите
          заявку. Цены указаны для Москвы, взятие биоматериала оплачивается отдельно.
        </p>
        <p className="site-footer__meta">
          © 2026 ДНКОМ. Реквизиты и номер медицинской лицензии — по данным ДНКОМ при размещении.
        </p>
      </div>
    </footer>
  );
}
