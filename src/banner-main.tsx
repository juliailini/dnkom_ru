import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PromoBanner } from './components/PromoBanner';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/banner.css';

const target = './index.html';

function BannerDemo() {
  return (
    <main className="banner-demo">
      <div className="container">
        <h1 className="banner-demo__title">Промобаннер для главной страницы dnkom.ru</h1>
        <p className="banner-demo__lead">
          Демонстрация размещения. Ссылка ведёт на спецпроект и передаёт UTM-метки; просмотр (50% площади в зоне
          видимости) и клик отправляются в слой аналитики.
        </p>

        <h2 className="banner-demo__label">Десктоп, 1240 × 360</h2>
        <div className="banner-demo__frame banner-demo__frame--desktop">
          <PromoBanner placement="desktop" href={target} />
        </div>

        <h2 className="banner-demo__label">Мобильная версия, 360 × 520</h2>
        <div className="banner-demo__frame banner-demo__frame--mobile">
          <PromoBanner placement="mobile" href={target} />
        </div>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BannerDemo />
  </StrictMode>,
);
