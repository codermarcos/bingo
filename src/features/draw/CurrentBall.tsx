import { ballLabel, columnOf, TOTAL_BALLS } from '../../domain/bingo.ts';
import styles from './CurrentBall.module.css';

const RECENT = 4;

interface Props {
  drawn: readonly number[];
  onRepeat: (ball: number) => void;
}

function progress(count: number): string {
  if (count === 0) return 'Inicie o sorteio';
  if (count === TOTAL_BALLS) return `Todos os ${TOTAL_BALLS} saíram`;
  const left = TOTAL_BALLS - count;
  return `${count} ${count > 1 ? 'sorteados' : 'sorteado'}, ${left > 1 ? 'faltam' : 'falta'} ${left}`;
}

function RecentBalls({ drawn }: { drawn: readonly number[] }) {
  const recent = drawn.slice(-RECENT - 1, -1).toReversed();
  if (recent.length === 0) return drawn.length > 0 && <span>Toque em um número para ouvir</span>;
  return recent.map((ball) => (
    <b key={ball} data-column={columnOf(ball)}>
      {ballLabel(ball)}
    </b>
  ));
}

export function CurrentBall({ drawn, onRepeat }: Props) {
  const current = drawn.at(-1);
  return (
    <div className={styles.current}>
      <button
        type="button"
        className={styles.ball}
        data-column={current === undefined ? undefined : columnOf(current)}
        disabled={current === undefined}
        aria-label={current === undefined ? 'Nenhum número sorteado' : `Repetir ${ballLabel(current)}`}
        onClick={() => {
          if (current !== undefined) onRepeat(current);
        }}
      >
        {current === undefined ? '?' : ballLabel(current)}
      </button>
      <div>
        <p className={styles.count} aria-live="polite">
          {progress(drawn.length)}
        </p>
        <div className={styles.recent}>
          <RecentBalls drawn={drawn} />
        </div>
      </div>
    </div>
  );
}
