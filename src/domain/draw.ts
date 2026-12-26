import { ALL_BALLS, isBall } from './bingo.ts';

export type RandomUint32 = () => number;

const UINT32_RANGE = 2 ** 32;

const cryptoUint32: RandomUint32 = () => crypto.getRandomValues(new Uint32Array(1))[0];

/**
 * Escolhe um item com chance igual para todos. Descarta os valores da sobra da
 * divisão, porque um `%` direto favoreceria os primeiros itens da lista.
 */
export function pickRandom<Item>(items: readonly Item[], random: RandomUint32 = cryptoUint32): Item {
  if (items.length === 0) throw new RangeError('Não há itens para sortear.');
  const fairLimit = Math.floor(UINT32_RANGE / items.length) * items.length;
  let value = random();
  while (value >= fairLimit) value = random();
  return items[value % items.length];
}

export const remainingBalls = (drawn: readonly number[]): number[] => ALL_BALLS.filter((ball) => !drawn.includes(ball));

/** Lê o jogo salvo e descarta qualquer valor inválido ou repetido. */
export function parseDrawn(saved: unknown): number[] | null {
  return Array.isArray(saved) ? [...new Set(saved.filter(isBall))] : null;
}
