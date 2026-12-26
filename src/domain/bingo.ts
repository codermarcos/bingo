/** Regras básicas do bingo de 75 bolas: letras, colunas e nomes das bolas. */
export const LETTERS = ['B', 'I', 'N', 'G', 'O'] as const;
export const BALLS_PER_COLUMN = 15;
export const TOTAL_BALLS = LETTERS.length * BALLS_PER_COLUMN;

export const columnOf = (ball: number): number => Math.floor((ball - 1) / BALLS_PER_COLUMN);

export const ballLabel = (ball: number): string => `${LETTERS[columnOf(ball)]} ${ball}`;

export const isBall = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= TOTAL_BALLS;

/** Bolas de uma coluna: 0 devolve 1 a 15, 1 devolve 16 a 30 e assim por diante. */
export const ballsOfColumn = (column: number): number[] =>
  Array.from({ length: BALLS_PER_COLUMN }, (_, index) => column * BALLS_PER_COLUMN + index + 1);

export const ALL_BALLS: readonly number[] = LETTERS.flatMap((_, column) => ballsOfColumn(column));
