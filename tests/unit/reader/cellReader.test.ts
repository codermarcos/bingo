import { describe, expect, it } from 'vitest';
import { type CellReading, resolveColumn } from '../../../src/reader/cellReader.ts';

function reading(text: string, scores: Record<number, number>): CellReading {
  const all = new Float32Array(76).fill(-30);
  for (const [ball, score] of Object.entries(scores)) all[Number(ball)] = score;
  return { text, scores: all };
}

describe('resolveColumn', () => {
  it('aceita a leitura clara', () => {
    const { cells } = resolveColumn([reading('7', { 7: -0.01, 1: -6 })], 0);
    expect(cells).toEqual([{ number: 7, uncertain: false }]);
  });

  it('não repete número: a segunda casa fica com a outra opção e pede conferência', () => {
    const { cells } = resolveColumn([reading('8', { 8: -0.1, 3: -9 }), reading('8', { 8: -0.4, 3: -1.1 })], 0);
    expect(cells).toEqual([
      { number: 8, uncertain: false },
      { number: 3, uncertain: true },
    ]);
  });

  it('corrige pela coluna, mas avisa quando a rede leu outra coisa', () => {
    const [cell] = resolveColumn([reading('13', { 28: -20, 18: -2, 13: -0.1 })], 1).cells;
    expect(cell).toEqual({ number: 18, uncertain: true });
  });

  it('avisa quando duas opções ficam parecidas', () => {
    const [cell] = resolveColumn([reading('5', { 5: -0.6, 6: -0.9 })], 0).cells;
    expect(cell.uncertain).toBe(true);
  });

  it('deixa em branco a casa ilegível', () => {
    expect(resolveColumn([reading('', {})], 0).cells).toEqual([{ number: null, uncertain: true }]);
  });
});
