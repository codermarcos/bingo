import { parseDrawn, pickRandom, remainingBalls } from '../../domain/draw.ts';
import { usePersistentReducer } from '../../shared/usePersistentReducer.ts';

type Action = { type: 'draw'; ball: number } | { type: 'undo' } | { type: 'reset' };

function drawReducer(drawn: readonly number[], action: Action): readonly number[] {
  switch (action.type) {
    case 'draw':
      return drawn.includes(action.ball) ? drawn : [...drawn, action.ball];
    case 'undo':
      return drawn.slice(0, -1);
    case 'reset':
      return [];
  }
}

const STORAGE = { key: 'sorteador-de-bingo:sorteio', initial: [] as readonly number[], parse: parseDrawn };

export function useDraw() {
  const [drawn, dispatch] = usePersistentReducer(drawReducer, STORAGE);

  /** Sorteia e devolve a bola, para quem chamou poder ler em voz alta. */
  const draw = () => {
    const ball = pickRandom(remainingBalls(drawn));
    dispatch({ type: 'draw', ball });
    return ball;
  };
  const undo = () => {
    dispatch({ type: 'undo' });
  };
  const reset = () => {
    dispatch({ type: 'reset' });
  };

  return { drawn, draw, undo, reset };
}
