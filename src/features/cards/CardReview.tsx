import { type SubmitEvent, useRef, useState } from 'react';
import { LETTERS } from '../../domain/bingo.ts';
import { CARD_SIZE, FREE_CELL, invalidCells } from '../../domain/card.ts';
import { CardGrid } from './CardGrid.tsx';
import styles from './CardReview.module.css';
import type { CardsAction, Draft } from './cardsState.ts';

interface Props {
  draft: Draft;
  waiting: number;
  dispatch: (action: CardsAction) => void;
}

const COLUMN_RANGES = 'B 1 a 15, I 16 a 30, N 31 a 45, G 46 a 60, O 61 a 75';

const cellsToCheck = ({ numbers, uncertain, isTyped }: Draft) =>
  isTyped
    ? []
    : numbers.flatMap((n, cell) => (cell !== FREE_CELL && (n === null || uncertain.includes(cell)) ? [cell] : []));

function instructions(draft: Draft): string {
  const count = cellsToCheck(draft).length;
  if (draft.isTyped) return 'Digite os 24 números.';
  if (count === 0) return 'Confira os 24 números e salve.';
  return `Li a cartela, mas confira ${count > 1 ? `as ${count} casas` : 'a casa'} em amarelo.`;
}

const problem = (count: number) =>
  `Corrija ${count > 1 ? `as ${count} casas` : 'a casa'} em amarelo: vazia, repetida ou fora da coluna (${COLUMN_RANGES}).`;

export function CardReview({ draft, waiting, dispatch }: Props) {
  const [rejected, setRejected] = useState<number[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const highlighted = new Set([...cellsToCheck(draft), ...rejected]);

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const invalid = invalidCells(draft.numbers);
    setRejected(invalid);
    if (invalid.length === 0) dispatch({ type: 'save' });
    else form.current?.querySelector<HTMLInputElement>(`[name="casa-${invalid[0]}"]`)?.focus();
  };

  const handleNumber = (cell: number, text: string) => {
    setRejected(rejected.filter((other) => other !== cell));
    dispatch({ type: 'setNumber', cell, number: Number.parseInt(text, 10) || null });
  };

  return (
    <form ref={form} className={styles.review} onSubmit={handleSubmit} noValidate>
      <h2>{waiting > 0 ? `Confira a cartela (mais ${waiting} na fila)` : 'Confira a cartela'}</h2>
      <p>{instructions(draft)}</p>
      {draft.preview && <img src={draft.preview} alt="Foto da cartela, já alinhada" />}
      <CardGrid
        renderCell={(cell) => (
          <input
            key={cell}
            name={`casa-${cell}`}
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            aria-label={`${LETTERS[cell % CARD_SIZE]}, linha ${Math.floor(cell / CARD_SIZE) + 1}`}
            aria-invalid={highlighted.has(cell)}
            value={draft.numbers[cell] ?? ''}
            onChange={(event) => {
              handleNumber(cell, event.target.value);
            }}
          />
        )}
      />
      <label>
        Série ou nome de quem joga
        <input
          name="nome"
          autoComplete="off"
          maxLength={40}
          value={draft.name}
          onChange={(event) => {
            dispatch({ type: 'setName', name: event.target.value });
          }}
        />
      </label>
      {rejected.length > 0 && (
        <p className={styles.error} role="alert">
          {problem(rejected.length)}
        </p>
      )}
      <div className="buttons">
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'discard' });
          }}
        >
          Descartar
        </button>
        <button type="submit" className="primary">
          Salvar cartela
        </button>
      </div>
    </form>
  );
}
