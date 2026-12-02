import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { captureUtm } from './services/utm';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/app.css';

// UTM фиксируются синхронно при входе, до первого рендера и любых переходов
captureUtm();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
