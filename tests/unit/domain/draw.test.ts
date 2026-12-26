import { describe, expect, it } from 'vitest';
import { parseDrawn, pickRandom, remainingBalls } from '../../../src/domain/draw.ts';

describe('pickRandom', () => {
  it('descarta valores da sobra, para não favorecer os primeiros itens', () => {
    const values = [2 ** 32 - 1, 4];
    expect(pickRandom(['a', 'b', 'c'], () => values.shift() ?? 0)).toBe('b');
  });

  it('distribui os sorteios por igual', () => {
    const counts = new Map<number, number>();
    for (let i = 0; i < 30_000; i++) {
      const item = pickRandom([1, 2, 3]);
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
    for (const count of counts.values()) expect(Math.abs(count - 10_000)).toBeLessThan(600);
  });

  it('recusa uma lista vazia', () => {
    expect(() => pickRandom([])).toThrow(RangeError);
  });
});

describe('sorteio', () => {
  it('nunca repete e termina depois de 75 bolas', () => {
    const drawn: number[] = [];
    while (remainingBalls(drawn).length > 0) drawn.push(pickRandom(remainingBalls(drawn)));
    expect(new Set(drawn).size).toBe(75);
  });

  it('recupera o jogo salvo sem valores inválidos ou repetidos', () => {
    expect(parseDrawn([7, 7, 0, 99, 'x', 12])).toEqual([7, 12]);
    expect(parseDrawn({ drawn: [1] })).toBeNull();
  });
});
