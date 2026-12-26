import { describe, expect, it } from 'vitest';
import { emptyNumbers, invalidCells, leaders, missingToWin } from '../../../src/domain/card.ts';
import { SAMPLE_NUMBERS } from '../../support/cards.ts';

const COLUMN_N = [36, 32, 42, 35];
const DIAGONAL = [5, 30, 54, 71];

describe('missingToWin', () => {
  it('conta a casa livre como marcada', () => {
    expect(missingToWin(SAMPLE_NUMBERS, [], 'line')).toBe(4);
    expect(missingToWin(SAMPLE_NUMBERS, [], 'full')).toBe(24);
  });

  it('dá bingo ao completar uma coluna', () => {
    expect(missingToWin(SAMPLE_NUMBERS, COLUMN_N.slice(1), 'line')).toBe(1);
    expect(missingToWin(SAMPLE_NUMBERS, COLUMN_N, 'line')).toBe(0);
  });

  it('dá bingo ao completar uma linha', () => {
    expect(missingToWin(SAMPLE_NUMBERS, [5, 28, 36, 55, 63], 'line')).toBe(0);
  });

  it('só aceita a diagonal quando a regra permite', () => {
    expect(missingToWin(SAMPLE_NUMBERS, DIAGONAL, 'diagonal')).toBe(0);
    expect(missingToWin(SAMPLE_NUMBERS, DIAGONAL, 'line')).toBeGreaterThan(0);
  });

  it('exige as 24 casas na cartela cheia', () => {
    const all = SAMPLE_NUMBERS.filter((number) => number !== null);
    expect(missingToWin(SAMPLE_NUMBERS, all.slice(1), 'full')).toBe(1);
    expect(missingToWin(SAMPLE_NUMBERS, all, 'full')).toBe(0);
  });

  it('nunca considera marcada uma casa que ficou vazia', () => {
    expect(missingToWin(emptyNumbers(), [1, 2, 3], 'full')).toBe(24);
  });
});

describe('leaders', () => {
  const other = SAMPLE_NUMBERS.map((number) => (number === 36 ? 31 : number));
  const cards = [
    { id: '1', name: 'Ana', numbers: SAMPLE_NUMBERS },
    { id: '2', name: 'Beto', numbers: other },
  ];

  it('mostra todos os empatados', () => {
    expect(leaders(cards, [32], 'line')).toEqual({ missing: 3, names: ['Ana', 'Beto'] });
  });

  it('mostra só quem fez bingo', () => {
    expect(leaders(cards, COLUMN_N, 'line')).toEqual({ missing: 0, names: ['Ana'] });
  });

  it('não tem líder sem cartelas', () => {
    expect(leaders([], [1], 'line')).toBeNull();
  });
});

describe('invalidCells', () => {
  const withCell = (cell: number, value: number | null) => SAMPLE_NUMBERS.with(cell, value);

  it.each([
    ['cartela correta', SAMPLE_NUMBERS, []],
    ['casa vazia', withCell(3, null), [3]],
    ['número de outra coluna', withCell(0, 40), [0]],
    ['número repetido', withCell(0, 11), [0, 5]],
  ])('%s', (_, numbers, expected) => {
    expect(invalidCells(numbers)).toEqual(expected);
  });
});
