import { formatDelta, pluralize } from '../domain/ranking';

export function DeltaBadge({ delta, pending = false, verbose = false }: { delta: number; pending?: boolean; verbose?: boolean }) {
  const kind = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const text = verbose
    ? delta === 0
      ? 'Без изменений'
      : `${delta > 0 ? 'Планируемый рост' : 'Снижение приоритета'}: ${formatDelta(delta)} ${pluralize(delta, ['балл', 'балла', 'баллов'])}`
    : formatDelta(delta);
  return (
    <span className={`delta delta--${kind}${pending ? ' delta--pending' : ''}`} aria-live={verbose ? 'polite' : undefined}>
      {!verbose && <span className="visually-hidden">Изменение: </span>}
      {text}
    </span>
  );
}
