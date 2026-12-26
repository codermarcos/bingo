import { describe, expect, it } from 'vitest';
import { ALL_BALLS, ballLabel, ballsOfColumn, columnOf, isBall } from '../../../src/domain/bingo.ts';

describe('bolas do bingo', () => {
  it('tem 75 bolas, de 1 a 75', () => {
    expect(ALL_BALLS).toHaveLength(75);
    expect(ALL_BALLS[0]).toBe(1);
    expect(ALL_BALLS.at(-1)).toBe(75);
  });

  it.each([
    [1, 'B 1'],
    [15, 'B 15'],
    [16, 'I 16'],
    [45, 'N 45'],
    [60, 'G 60'],
    [75, 'O 75'],
  ])('a bola %i se chama %s', (ball, label) => {
    expect(ballLabel(ball)).toBe(label);
  });

  it('cada coluna contém exatamente as suas bolas', () => {
    for (const column of [0, 1, 2, 3, 4]) {
      expect(ballsOfColumn(column).every((ball) => columnOf(ball) === column)).toBe(true);
    }
  });

  it.each([0, 76, 1.5, -3, Number.NaN, '7', null])('%s não é uma bola', (value) => {
    expect(isBall(value)).toBe(false);
  });
});
