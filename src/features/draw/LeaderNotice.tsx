import type { Standing } from '../../domain/card.ts';
import styles from './LeaderNotice.module.css';

const MAX_NAMES = 4;

function summarize(names: readonly string[]): string {
  const shown = names.slice(0, MAX_NAMES).join(', ');
  return names.length > MAX_NAMES ? `${shown} e mais ${names.length - MAX_NAMES}` : shown;
}

function message({ missing, names }: Standing): string {
  if (missing === 0) return `Bingo! ${summarize(names)}`;
  return `${missing > 1 ? 'Faltam' : 'Falta'} ${missing} para: ${summarize(names)}`;
}

interface Props {
  standing: Standing;
  onOpen: () => void;
}

export function LeaderNotice({ standing, onOpen }: Props) {
  return (
    <button type="button" className={styles.notice} data-won={standing.missing === 0} onClick={onOpen}>
      {message(standing)}
    </button>
  );
}
