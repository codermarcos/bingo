import { TOTAL_BALLS } from '../../domain/bingo.ts';
import type { Standing } from '../../domain/card.ts';
import { Board } from './Board.tsx';
import { CurrentBall } from './CurrentBall.tsx';
import styles from './DrawScreen.module.css';
import { LeaderNotice } from './LeaderNotice.tsx';

interface Props {
  drawn: readonly number[];
  standing: Standing | null;
  message: string;
  onDraw: () => void;
  onUndo: () => void;
  onSpeak: (ball: number) => void;
  onOpenCards: () => void;
}

export function DrawScreen({ drawn, standing, message, onDraw, onUndo, onSpeak, onOpenCards }: Props) {
  return (
    <section className={styles.screen} aria-label="Sorteio">
      <CurrentBall drawn={drawn} onRepeat={onSpeak} />
      <output className={styles.message}>{message}</output>
      {standing && drawn.length > 0 && <LeaderNotice standing={standing} onOpen={onOpenCards} />}
      <Board drawn={drawn} onBallClick={onSpeak} />
      <footer className={styles.actions}>
        <button type="button" disabled={drawn.length === 0} onClick={onUndo}>
          Desfazer
        </button>
        <button type="button" className={styles.draw} disabled={drawn.length === TOTAL_BALLS} onClick={onDraw}>
          Sortear
        </button>
      </footer>
    </section>
  );
}
