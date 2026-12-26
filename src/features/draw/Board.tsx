import { BALLS_PER_COLUMN, ballLabel, ballsOfColumn, LETTERS } from '../../domain/bingo.ts';
import styles from './Board.module.css';

interface Props {
  drawn: readonly number[];
  onBallClick: (ball: number) => void;
}

const COLUMNS = LETTERS.map((_, column) => ballsOfColumn(column));
const ROWS = Array.from({ length: BALLS_PER_COLUMN }, (_, row) => COLUMNS.map((balls) => balls[row]));

export function Board({ drawn, onBallClick }: Props) {
  const current = drawn.at(-1);
  const called = new Set(drawn);
  return (
    <div className={styles.board}>
      {LETTERS.map((letter) => (
        <div key={letter} className={styles.letter} aria-hidden>
          {letter}
        </div>
      ))}
      {ROWS.flat().map((ball, index) => (
        <button
          key={ball}
          type="button"
          data-column={index % LETTERS.length}
          data-drawn={called.has(ball)}
          data-current={ball === current}
          aria-label={`${ballLabel(ball)}, ${called.has(ball) ? 'sorteado' : 'não sorteado'}`}
          onClick={() => {
            onBallClick(ball);
          }}
        >
          {ball}
        </button>
      ))}
    </div>
  );
}
