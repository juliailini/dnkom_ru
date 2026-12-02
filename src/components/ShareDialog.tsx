import { useEffect, useMemo, useState } from 'react';
import { track } from '../services/analytics';
import { canvasToBlob, renderShareCard, type CardAxis, type CardFormat } from '../services/share/shareCard';
import { Dialog } from './Dialog';

export const PROJECT_URL_LABEL = 'dnkom.ru/newyear2027';

export function projectUrl(source: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?utm_source=${encodeURIComponent(source)}&utm_medium=social&utm_campaign=newyear2027`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  axes: CardAxis[];
  wish: string;
  title: string;
}

export function ShareDialog({ open, onClose, axes, wish, title }: Props) {
  const [format, setFormat] = useState<CardFormat>('square');
  const [withWish, setWithWish] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const key = useMemo(() => JSON.stringify({ axes, format, withWish, wish }), [axes, format, withWish, wish]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let url: string | null = null;
    renderShareCard({ axes, format, wish: withWish ? wish.trim() : undefined, url: PROJECT_URL_LABEL })
      .then(canvasToBlob)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
      })
      .catch(() => setStatus('Не получилось подготовить изображение. Попробуйте ещё раз.'));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key]);

  const fileName = `koleso-goda-2027-${format === 'square' ? '1080x1080' : '1080x1920'}.png`;

  const getFile = async () => {
    const canvas = await renderShareCard({ axes, format, wish: withWish ? wish.trim() : undefined, url: PROJECT_URL_LABEL });
    const blob = await canvasToBlob(canvas);
    return new File([blob], fileName, { type: 'image/png' });
  };

  const shareNative = async () => {
    try {
      const file = await getFile();
      const data: ShareData = {
        title: 'Моё колесо года — 2027',
        text: 'Подвожу итоги 2026 и загадываю 2027. Попробуйте тоже:',
        url: projectUrl('share'),
      };
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ ...data, files: [file] });
      } else if (navigator.share) {
        await navigator.share(data);
      } else {
        setStatus('Системное меню недоступно в этом браузере — сохраните изображение или скопируйте ссылку.');
        return;
      }
      track('wheel_share', { method: 'native', format });
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') setStatus('Не удалось открыть меню «Поделиться».');
    }
  };

  const download = async () => {
    const file = await getFile();
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    track('wheel_save', { method: 'image', format });
    setStatus('Изображение сохранено.');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(projectUrl('share_link'));
      setStatus('Ссылка на спецпроект скопирована.');
      track('wheel_share', { method: 'copy_link' });
    } catch {
      setStatus(`Скопируйте ссылку вручную: ${PROJECT_URL_LABEL}`);
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Dialog open={open} onClose={onClose} title={title} className="dialog--share">
      <div className="share">
        <div className={`share__preview share__preview--${format}`}>
          {preview ? <img src={preview} alt="Предпросмотр карточки «Моё колесо года — 2027»" /> : <div className="share__skeleton" />}
        </div>
        <div className="share__controls">
          <fieldset className="segmented">
            <legend className="visually-hidden">Формат изображения</legend>
            <label>
              <input type="radio" name="format" checked={format === 'square'} onChange={() => setFormat('square')} />
              <span>Публикация 1080×1080</span>
            </label>
            <label>
              <input type="radio" name="format" checked={format === 'story'} onChange={() => setFormat('story')} />
              <span>Stories 1080×1920</span>
            </label>
          </fieldset>

          {wish.trim() && (
            <label className="checkbox">
              <input type="checkbox" checked={withWish} onChange={(e) => setWithWish(e.target.checked)} />
              <span>Показать моё желание на карточке</span>
            </label>
          )}
          <p className="share__note">
            На карточке только колесо года. Оценки по сферам видны тем, кому вы её отправите, а список исследований не
            попадает на неё никогда.
          </p>

          <div className="share__actions">
            {canNativeShare && (
              <button type="button" className="btn btn--primary" onClick={shareNative}>
                Отправить в Telegram, MAX и др.
              </button>
            )}
            <button type="button" className={`btn ${canNativeShare ? 'btn--ghost' : 'btn--primary'}`} onClick={download}>
              Сохранить изображение
            </button>
            <button type="button" className="btn btn--ghost" onClick={copyLink}>
              Скопировать ссылку
            </button>
          </div>
          <p className="share__status" role="status">
            {status}
          </p>
        </div>
      </div>
    </Dialog>
  );
}
