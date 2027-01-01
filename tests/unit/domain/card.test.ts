import { describe, expect, it } from 'vitest';
import { emptyNumbers, invalidCells, missingToWin, prizeOf, standingOf } from '../../../src/domain/card.ts';
import { SAMPLE_NUMBERS } from '../../support/cards.ts';

const COLUMN_N = [36, 32, 42, 35];
const DIAGONAL = [5, 30, 54, 71];
const OTHER_DIAGONAL = [63, 50, 27, 14];
const ALL = SAMPLE_NUMBERS.filter((number) => number !== null);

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

  it.each([
    ['principal', DIAGONAL],
    ['inversa', OTHER_DIAGONAL],
  ])('dá bingo ao completar a diagonal %s', (_, diagonal) => {
    expect(missingToWin(SAMPLE_NUMBERS, diagonal.slice(1), 'line')).toBe(1);
    expect(missingToWin(SAMPLE_NUMBERS, diagonal, 'line')).toBe(0);
  });

  it('exige as 24 casas na cartela cheia', () => {
    expect(missingToWin(SAMPLE_NUMBERS, ALL.slice(1), 'full')).toBe(1);
    expect(missingToWin(SAMPLE_NUMBERS, ALL, 'full')).toBe(0);
  });

  it('nunca considera marcada uma casa que ficou vazia', () => {
    expect(missingToWin(emptyNumbers(), [1, 2, 3], 'full')).toBe(24);
  });
});

describe('prizeOf', () => {
  it('separa a quina da cartela cheia', () => {
    expect(prizeOf(SAMPLE_NUMBERS, DIAGONAL.slice(1), 'line')).toBeNull();
    expect(prizeOf(SAMPLE_NUMBERS, DIAGONAL, 'line')).toBe('line');
    expect(prizeOf(SAMPLE_NUMBERS, ALL, 'line')).toBe('full');
  });

  it('não conta a quina quando só vale a cartela cheia', () => {
    expect(prizeOf(SAMPLE_NUMBERS, DIAGONAL, 'full')).toBeNull();
    expect(prizeOf(SAMPLE_NUMBERS, ALL, 'full')).toBe('full');
  });
});

describe('standingOf', () => {
  const other = SAMPLE_NUMBERS.map((number) => (number === 36 ? 31 : number));
  const cards = [
    { id: '1', name: 'Ana', numbers: SAMPLE_NUMBERS },
    { id: '2', name: 'Beto', numbers: other },
  ];

  it('mostra todos os empatados', () => {
    expect(standingOf(cards, [32], 'line')).toEqual({ prize: 'line', missing: 3, names: ['Ana', 'Beto'] });
  });

  it('mostra só quem fez a quina', () => {
    expect(standingOf(cards, COLUMN_N, 'line')).toEqual({ prize: 'line', missing: 0, names: ['Ana'] });
  });

  it('na bola seguinte à quina, volta para quem ainda não fez', () => {
    expect(standingOf(cards, [...COLUMN_N, 1], 'line')).toEqual({ prize: 'line', missing: 1, names: ['Beto'] });
    expect(standingOf(cards.slice(0, 1), [...COLUMN_N, 1], 'line')).toBeNull();
  });

  it('avisa de novo quando a mesma cartela fecha outra quina', () => {
    const drawn = [...COLUMN_N, ...DIAGONAL];
    expect(standingOf(cards.slice(0, 1), drawn, 'line')).toEqual({ prize: 'line', missing: 0, names: ['Ana'] });
  });

  it.each(['line', 'full'] as const)('mantém a cartela cheia nas bolas seguintes (regra %s)', (rule) => {
    const expected = { prize: 'full', missing: 0, names: ['Ana'] };
    expect(standingOf(cards, ALL, rule)).toEqual(expected);
    expect(standingOf(cards, [...ALL, 1], rule)).toEqual(expected);
  });

  it('não avisa a quina quando só vale a cartela cheia', () => {
    expect(standingOf(cards, COLUMN_N, 'full')).toEqual({ prize: 'full', missing: 20, names: ['Ana'] });
  });

  it('não tem aviso sem cartelas', () => {
    expect(standingOf([], [1], 'line')).toBeNull();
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
