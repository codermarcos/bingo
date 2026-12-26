import type { ReactNode } from 'react';
import { LETTERS } from '../../domain/bingo.ts';
import { CELL_COUNT, FREE_CELL } from '../../domain/card.ts';
import styles from './CardGrid.module.css';

const CELLS = Array.from({ length: CELL_COUNT }, (_, cell) => cell);

/** Moldura 5x5 com as letras e a casa livre. Quem usa decide o que vai em cada casa. */
export function CardGrid({ renderCell }: { renderCell: (cell: number) => ReactNode }) {
  return (
    <div className={styles.grid}>
      {LETTERS.map((letter) => (
        <b key={letter}>{letter}</b>
      ))}
      {CELLS.map((cell) =>
        cell === FREE_CELL ? (
          <span key={cell} data-column={2} data-drawn>
            Livre
          </span>
        ) : (
          renderCell(cell)
        ),
      )}
    </div>
  );
}
