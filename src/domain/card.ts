import { columnOf, isBall, LETTERS } from './bingo.ts';

export const CARD_SIZE = LETTERS.length;
export const CELL_COUNT = CARD_SIZE * CARD_SIZE;
export const FREE_CELL = 12;

/** Casas lidas linha a linha. A casa livre e as que faltam preencher são `null`. */
export type CardNumbers = readonly (number | null)[];

export interface Card {
  id: string;
  name: string;
  numbers: CardNumbers;
}

export const WIN_RULES = ['line', 'diagonal', 'full'] as const;
export type WinRule = (typeof WIN_RULES)[number];

const INDEXES = Array.from({ length: CARD_SIZE }, (_, index) => index);
const ROWS_AND_COLUMNS = INDEXES.flatMap((line) => [
  INDEXES.map((step) => line * CARD_SIZE + step),
  INDEXES.map((step) => step * CARD_SIZE + line),
]);
const DIAGONALS = [INDEXES.map((step) => step * (CARD_SIZE + 1)), INDEXES.map((step) => (step + 1) * (CARD_SIZE - 1))];
const WINNING_LINES: Record<WinRule, readonly number[][]> = {
  line: ROWS_AND_COLUMNS,
  diagonal: [...ROWS_AND_COLUMNS, ...DIAGONALS],
  full: [Array.from({ length: CELL_COUNT }, (_, cell) => cell)],
};

/** Quantas bolas ainda faltam para a cartela ganhar. Zero é bingo. */
export function missingToWin(numbers: CardNumbers, drawn: readonly number[], rule: WinRule): number {
  const called = new Set(drawn);
  const isMissing = (cell: number) => {
    const number = numbers[cell];
    return cell !== FREE_CELL && (number === null || !called.has(number));
  };
  return Math.min(...WINNING_LINES[rule].map((line) => line.filter(isMissing).length));
}

export interface Standing {
  missing: number;
  names: string[];
}

/** Quem está mais perto de ganhar, ou quem já ganhou quando `missing` é zero. */
export function leaders(cards: readonly Card[], drawn: readonly number[], rule: WinRule): Standing | null {
  if (cards.length === 0) return null;
  const missing = cards.map((card) => missingToWin(card.numbers, drawn, rule));
  const best = Math.min(...missing);
  return { missing: best, names: cards.filter((_, i) => missing[i] === best).map((card) => card.name) };
}

/** Casas vazias, repetidas ou com número que não pertence à coluna. */
export function invalidCells(numbers: CardNumbers): number[] {
  return numbers.flatMap((number, cell) => {
    if (cell === FREE_CELL) return [];
    const fits = isBall(number) && columnOf(number) === cell % CARD_SIZE;
    const repeated = numbers.indexOf(number) !== numbers.lastIndexOf(number);
    return fits && !repeated ? [] : [cell];
  });
}

export const emptyNumbers = (): null[] => Array.from({ length: CELL_COUNT }, () => null);

export const sameNumbers = (a: CardNumbers, b: CardNumbers): boolean => a.every((number, cell) => number === b[cell]);
