import type { Standing, WinRule } from '../../domain/card.ts';
import styles from './LeaderNotice.module.css';

const MAX_NAMES = 4;
const PRIZE_NAMES: Record<WinRule, string> = { line: 'uma quina', full: 'cartela cheia' };
const list = new Intl.ListFormat('pt-BR');

function summarize(names: readonly string[]): string {
  const shown = names.slice(0, MAX_NAMES);
  return list.format(names.length > MAX_NAMES ? [...shown, `mais ${names.length - MAX_NAMES}`] : shown);
}

function message({ prize, missing, names }: Standing): string {
  if (missing === 0) return `${summarize(names)} ${names.length > 1 ? 'fizeram' : 'fez'} ${PRIZE_NAMES[prize]}!`;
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
