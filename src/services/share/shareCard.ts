/**
 * Генерация персональной карточки «Моё колесо года — 2027» на canvas без сторонних библиотек.
 * Форматы: 1080×1080 (публикация) и 1080×1920 (Stories).
 * Медицинские исследования на карточку не выводятся никогда; желание — только с явного согласия.
 */
export type CardFormat = 'square' | 'story';

export interface CardAxis {
  label: string;
  current: number;
  target: number;
}

export interface CardInput {
  axes: CardAxis[];
  format: CardFormat;
  wish?: string;
  url: string;
}

export const CARD_SIZES: Record<CardFormat, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
};

const C = {
  red: '#DA1F2B',
  redInk: '#BE1622',
  ink: '#1E2229',
  ink2: '#4A505C',
  grey: '#7D8491',
  line: '#E3E6EB',
  surface: '#F4F6F8',
  white: '#FFFFFF',
};

const DISPLAY = '"Unbounded", "Onest", system-ui, sans-serif';
const TEXT = '"Onest", system-ui, sans-serif';

function polygon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, values: number[]) {
  const n = values.length;
  ctx.beginPath();
  values.forEach((v, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const rr = (r * Math.max(0, Math.min(10, v))) / 10;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s,.;:!?]*\S*$/, '') + '…';
  }
  return lines;
}

function drawRadar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, axes: CardAxis[]) {
  const n = axes.length;
  ctx.lineJoin = 'round';
  // сетка
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  for (const v of [2, 4, 6, 8, 10]) {
    polygon(ctx, cx, cy, r, Array(n).fill(v));
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
  }
  // 2026
  polygon(ctx, cx, cy, r, axes.map((a) => a.current));
  ctx.fillStyle = 'rgba(125,132,145,0.16)';
  ctx.fill();
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = C.grey;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);
  // 2027
  polygon(ctx, cx, cy, r, axes.map((a) => a.target));
  ctx.fillStyle = 'rgba(218,31,43,0.16)';
  ctx.fill();
  ctx.strokeStyle = C.red;
  ctx.lineWidth = 6;
  ctx.stroke();
  // маркеры
  axes.forEach((ax, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r26 = (r * ax.current) / 10;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r26, cy + Math.sin(a) * r26, 8, 0, Math.PI * 2);
    ctx.fillStyle = C.white;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.grey;
    ctx.stroke();
    const r27 = (r * ax.target) / 10;
    const x = cx + Math.cos(a) * r27;
    const y = cy + Math.sin(a) * r27;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = C.red;
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  });
  // подписи
  axes.forEach((ax, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const lx = cx + Math.cos(a) * (r + 46);
    const ly = cy + Math.sin(a) * (r + 46);
    const align: CanvasTextAlign = Math.abs(Math.cos(a)) < 0.2 ? 'center' : Math.cos(a) > 0 ? 'left' : 'right';
    ctx.textAlign = align;
    const dy = Math.sin(a) < -0.8 ? -22 : Math.sin(a) > 0.5 ? 14 : -6;
    ctx.fillStyle = C.ink;
    ctx.font = `600 30px ${TEXT}`;
    ctx.fillText(ax.label, lx, ly + dy);
    ctx.font = `500 28px ${TEXT}`;
    const left = `${ax.current} → `;
    const right = `${ax.target}`;
    const wL = ctx.measureText(left).width;
    const wR = ctx.measureText(right).width;
    const startX = align === 'center' ? lx - (wL + wR) / 2 : align === 'left' ? lx : lx - (wL + wR);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.grey;
    ctx.fillText(left, startX, ly + dy + 36);
    ctx.fillStyle = C.redInk;
    ctx.font = `700 28px ${TEXT}`;
    ctx.fillText(right, startX + wL, ly + dy + 36);
  });
}

export async function renderShareCard(input: CardInput): Promise<HTMLCanvasElement> {
  const { w, h } = CARD_SIZES[input.format];
  try {
    // Ждём фирменные шрифты не дольше 1,5 с: при медленной сети карточка рисуется системными.
    await Promise.race([
      Promise.all([
        document.fonts.load(`700 120px "Unbounded"`),
        document.fonts.load(`600 30px "Onest"`),
        document.fonts.load(`500 30px "Onest"`),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    /* шрифты недоступны — используем системные */
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D недоступен');

  const story = input.format === 'story';
  const pad = 80;

  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  // красная полоса бренда
  ctx.fillStyle = C.red;
  ctx.fillRect(0, 0, w, 14);

  // шапка
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.redInk;
  ctx.font = `800 34px ${TEXT}`;
  ctx.fillText('ДНКОМ', pad, story ? 150 : 106);
  const brandW = ctx.measureText('ДНКОМ').width;
  ctx.fillStyle = C.ink2;
  ctx.font = `500 26px ${TEXT}`;
  ctx.fillText('лаборатория', pad + brandW + 16, story ? 150 : 106);

  ctx.fillStyle = C.ink;
  let titleBottom: number;
  if (story) {
    ctx.font = `700 84px ${DISPLAY}`;
    ctx.fillText('Моё колесо', pad, 300);
    ctx.fillText('года — 2027', pad, 400);
    titleBottom = 400;
  } else {
    ctx.font = `700 54px ${DISPLAY}`;
    ctx.fillText('Моё колесо года — 2027', pad, 190);
    titleBottom = 190;
  }

  const r = story ? 300 : 210;
  const cy = story ? 860 : 650;
  drawRadar(ctx, w / 2, cy, r, input.axes);

  // легенда: в Stories — под колесом, в квадрате — под заголовком
  const legendY = story ? cy + r + 150 : titleBottom + 62;
  const legendX = pad;
  ctx.font = `500 28px ${TEXT}`;
  ctx.textAlign = 'left';
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = C.grey;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(legendX, legendY - 10);
  ctx.lineTo(legendX + 50, legendY - 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.ink2;
  ctx.fillText('Итоги 2026', legendX + 66, legendY);
  ctx.strokeStyle = C.red;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(legendX + 280, legendY - 10);
  ctx.lineTo(legendX + 330, legendY - 10);
  ctx.stroke();
  ctx.fillText('Цели 2027', legendX + 346, legendY);

  if (input.wish) {
    if (story) {
      const y = legendY + 100;
      ctx.font = `500 38px ${TEXT}`;
      const lines = wrap(ctx, `«${input.wish}»`, w - pad * 2 - 80, 3);
      const boxH = 90 + lines.length * 52;
      ctx.fillStyle = C.surface;
      ctx.fillRect(pad, y, w - pad * 2, boxH);
      ctx.fillStyle = C.red;
      ctx.fillRect(pad, y, 8, boxH);
      ctx.fillStyle = C.ink2;
      ctx.font = `500 26px ${TEXT}`;
      ctx.fillText('Моё главное желание', pad + 40, y + 52);
      ctx.fillStyle = C.ink;
      ctx.font = `500 38px ${TEXT}`;
      lines.forEach((l, i) => ctx.fillText(l, pad + 40, y + 108 + i * 52));
    } else {
      ctx.fillStyle = C.ink2;
      ctx.font = `500 28px ${TEXT}`;
      const [line] = wrap(ctx, `Желание: «${input.wish}»`, w - pad * 2, 1);
      ctx.fillText(line, pad, legendY + 52);
    }
  }

  // подвал
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = `600 ${story ? 40 : 30}px ${TEXT}`;
  ctx.fillText('Большие планы начинаются с заботы о себе', pad, story ? h - 190 : h - 76);
  ctx.fillStyle = C.redInk;
  ctx.font = `600 ${story ? 32 : 24}px ${TEXT}`;
  ctx.fillText(input.url, pad, story ? h - 134 : h - 38);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}
