import { useEffect, useRef } from 'react';
import { track, trackOnce } from '../services/analytics';
import { YearMark } from './Hero';

interface Props {
  placement: 'desktop' | 'mobile';
  href: string;
  headline?: string;
  cta?: string;
}

/**
 * Промобаннер для главной страницы dnkom.ru. Самодостаточный блок: при размещении на сайте
 * переносится как HTML/CSS (см. docs/banner.md) либо встраивается этим компонентом.
 * Предупреждение «Имеются противопоказания…» обязательно для рекламы медицинских услуг
 * (ч. 7 ст. 24 Закона «О рекламе») и занимает не менее 5% площади баннера.
 */
export function PromoBanner({
  placement,
  href,
  headline = 'Подведите итоги 2026 и загадайте 2027',
  cta = 'Заполнить колесо года',
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.5)) {
          trackOnce(`banner-${placement}`, 'wheel_banner_view', { placement });
          io.disconnect();
        }
      },
      { threshold: [0.5] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement]);

  const url = new URL(href, window.location.href);
  url.searchParams.set('utm_source', 'dnkom.ru');
  url.searchParams.set('utm_medium', 'banner');
  url.searchParams.set('utm_campaign', 'newyear2027');
  url.searchParams.set('utm_content', `main_${placement}`);

  return (
    <section ref={ref} className={`promo promo--${placement}`} aria-label="Спецпроект «Колесо года — 2027»">
      <div className="promo__body">
        <div className="promo__text">
          <h2 className="promo__title">{headline}</h2>
          <p className="promo__sub">
            Оцените 7 сфер жизни за 2 минуты и получите персональный план заботы о здоровье на новый год
          </p>
          <a
            className="btn btn--primary btn--lg promo__cta"
            href={url.pathname + url.search}
            onClick={() => track('wheel_banner_click', { placement })}
          >
            {cta}
          </a>
        </div>
        <div className="promo__visual">
          <YearMark />
        </div>
      </div>
      <p className="promo__warning">Имеются противопоказания. Необходима консультация специалиста.</p>
    </section>
  );
}
