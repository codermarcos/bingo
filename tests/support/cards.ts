import type { CardNumbers } from '../../src/domain/card.ts';

const X = null;

/** Cartela válida usada em vários testes. A coluna N é 36, 32, livre, 42 e 35. */
// prettier-ignore
export const SAMPLE_NUMBERS: CardNumbers = [
  5, 28, 36, 55, 63,
  11, 30, 32, 50, 64,
  15, 20, X, 52, 68,
  12, 27, 42, 54, 69,
  14, 23, 35, 46, 71,
];

/** Gerador pseudoaleatório com semente: a mesma semente dá sempre a mesma sequência. */
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d_2b_79_f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}
