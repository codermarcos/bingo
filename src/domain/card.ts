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

/** `line` é a quina: cinco casas seguidas em linha, coluna ou diagonal. */
export const WIN_RULES = ['line', 'full'] as const;
export type WinRule = (typeof WIN_RULES)[number];

const INDEXES = Array.from({ length: CARD_SIZE }, (_, index) => index);
const WINNING_LINES: Record<WinRule, readonly number[][]> = {
  line: [
    ...INDEXES.map((row) => INDEXES.map((step) => row * CARD_SIZE + step)),
    ...INDEXES.map((column) => INDEXES.map((step) => step * CARD_SIZE + column)),
    INDEXES.map((step) => step * (CARD_SIZE + 1)),
    INDEXES.map((step) => (step + 1) * (CARD_SIZE - 1)),
  ],
  full: [Array.from({ length: CELL_COUNT }, (_, cell) => cell)],
};

/** Quantas bolas faltam em cada linha que vale pela regra. */
function missingPerLine(numbers: CardNumbers, drawn: readonly number[], rule: WinRule): number[] {
  const called = new Set(drawn);
  const isMissing = (cell: number) => {
    const number = numbers[cell];
    return cell !== FREE_CELL && (number === null || !called.has(number));
  };
  return WINNING_LINES[rule].map((line) => line.filter(isMissing).length);
}

/** Quantas bolas ainda faltam para a cartela ganhar. Zero é bingo. */
export const missingToWin = (numbers: CardNumbers, drawn: readonly number[], rule: WinRule): number =>
  Math.min(...missingPerLine(numbers, drawn, rule));

/** O que a cartela já fez. A cartela cheia vale em qualquer regra e vem antes da quina. */
export function prizeOf(numbers: CardNumbers, drawn: readonly number[], rule: WinRule): WinRule | null {
  if (missingToWin(numbers, drawn, 'full') === 0) return 'full';
  return missingToWin(numbers, drawn, rule) === 0 ? rule : null;
}

/** Se a última bola fechou uma quina, mesmo que a cartela já tivesse outra. */
function hasNewLine(numbers: CardNumbers, drawn: readonly number[]): boolean {
  const before = missingPerLine(numbers, drawn.slice(0, -1), 'line');
  return missingPerLine(numbers, drawn, 'line').some((missing, line) => missing === 0 && before[line] > 0);
}

export interface Standing {
  /** O que foi feito, ou o que falta fazer quando `missing` não é zero. */
  prize: WinRule;
  missing: number;
  names: string[];
}

/**
 * O que avisar depois da última bola. A cartela cheia fica até o fim do jogo. A quina só
 * aparece na bola que a fechou: na seguinte, o aviso volta para quem ainda não fez a sua.
 */
export function standingOf(cards: readonly Card[], drawn: readonly number[], rule: WinRule): Standing | null {
  const namesOf = (test: (numbers: CardNumbers) => boolean) =>
    cards.filter(({ numbers }) => test(numbers)).map(({ name }) => name);

  const full = namesOf((numbers) => prizeOf(numbers, drawn, rule) === 'full');
  if (full.length > 0) return { prize: 'full', missing: 0, names: full };

  const lines = rule === 'line' ? namesOf((numbers) => hasNewLine(numbers, drawn)) : [];
  if (lines.length > 0) return { prize: 'line', missing: 0, names: lines };

  const pending = cards.map(({ numbers }) => missingToWin(numbers, drawn, rule)).filter((missing) => missing > 0);
  if (pending.length === 0) return null;
  const missing = Math.min(...pending);
  return { prize: rule, missing, names: namesOf((numbers) => missingToWin(numbers, drawn, rule) === missing) };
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
