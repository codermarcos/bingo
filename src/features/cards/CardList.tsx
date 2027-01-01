import { type Card, CARD_SIZE, missingToWin, prizeOf, type WinRule } from '../../domain/card.ts';
import { ConfirmButton } from '../../shared/ConfirmButton.tsx';
import { CardGrid } from './CardGrid.tsx';
import styles from './CardList.module.css';
import type { CardsAction } from './cardsState.ts';

interface Props {
  cards: readonly Card[];
  drawn: readonly number[];
  rule: WinRule;
  dispatch: (action: CardsAction) => void;
}

const PRIZE_NAMES: Record<WinRule, string> = { line: 'Quina!', full: 'Cartela cheia!' };

const missingText = (missing: number): string => `${missing > 1 ? 'Faltam' : 'Falta'} ${missing}`;

export function CardList({ cards, drawn, rule, dispatch }: Props) {
  if (cards.length === 0) {
    return (
      <p>
        Fotografe cada cartela antes de riscar, de frente e com a grade inteira aparecendo. Dá para pôr mais de uma na
        mesma foto.
      </p>
    );
  }
  return cards.map(({ id, name, numbers }) => {
    const prize = prizeOf(numbers, drawn, rule);
    return (
      <article key={id} className={styles.card} aria-label={name}>
        <header>
          <h3>{name}</h3>
          <strong data-won={prize !== null}>
            {prize ? PRIZE_NAMES[prize] : missingText(missingToWin(numbers, drawn, rule))}
          </strong>
        </header>
        <CardGrid
          renderCell={(cell) => (
            <span key={cell} data-column={cell % CARD_SIZE} data-drawn={drawn.includes(numbers[cell] ?? 0)}>
              {numbers[cell]}
            </span>
          )}
        />
        <div className="buttons">
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'edit', id });
            }}
          >
            Editar
          </button>
          <ConfirmButton
            label="Excluir"
            onConfirm={() => {
              dispatch({ type: 'remove', id });
            }}
          />
        </div>
      </article>
    );
  });
}
