import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createDigitClassifier, mostLikely, normalizeDigit } from '../../../src/reader/classifier.ts';
import { createState, forward, INPUT_SIZE, splitWeights, WEIGHT_COUNT } from '../../../src/reader/network.ts';
import type { Raster } from '../../../src/reader/types.ts';
import { paintRect } from './drawing.ts';

const file = readFileSync('src/reader/weights.bin');
const weights = splitWeights(new Float32Array(new Uint8Array(file).buffer));

/** Desenha um dígito com os segmentos de um visor digital. */
function sevenSegments(on: string): Raster {
  const ink: Raster = { width: 60, height: 90, data: new Float32Array(60 * 90) };
  const segments: Record<string, [number, number, number, number]> = {
    a: [12, 10, 36, 7],
    b: [41, 10, 7, 36],
    c: [41, 42, 7, 37],
    d: [12, 72, 36, 7],
    e: [12, 42, 7, 37],
    f: [12, 10, 7, 36],
    g: [12, 41, 36, 7],
  };
  for (const name of on) paintRect(ink, segments[name], 1);
  return ink;
}

describe('rede neural', () => {
  it('usa exatamente os pesos do arquivo', () => {
    expect(file.byteLength).toBe(WEIGHT_COUNT * 4);
    expect(() => splitWeights(new Float32Array(3))).toThrow(RangeError);
  });

  it('devolve probabilidades que somam 1', () => {
    const output = forward(weights, new Float32Array(INPUT_SIZE ** 2).fill(0.3), createState());
    expect(output.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 5);
    expect(Math.min(...output)).toBeGreaterThanOrEqual(0);
  });

  it.each([
    [0, 'abcdef'],
    [2, 'abged'],
    [3, 'abgcd'],
    [5, 'afgcd'],
    [6, 'afgcde'],
    [8, 'abcdefg'],
  ])('reconhece o %i', (digit, on) => {
    const classify = createDigitClassifier(weights);
    expect(mostLikely(classify(sevenSegments(on), { x0: 12, y0: 10, x1: 47, y1: 78, area: 0 }))).toBe(digit);
  });
});

describe('normalizeDigit', () => {
  it('dá o mesmo resultado para o mesmo dígito em outra posição', () => {
    const draw = (left: number) => {
      const ink: Raster = { width: 100, height: 60, data: new Float32Array(6000) };
      paintRect(ink, [left, 10, 10, 40], 1);
      return normalizeDigit(ink, { x0: left, y0: 10, x1: left + 9, y1: 49, area: 400 });
    };
    expect(draw(5)).toEqual(draw(70));
  });
});
