import { describe, expect, it } from 'vitest';
import { fitProjection, rectify } from '../../../src/reader/geometry.ts';
import type { Point } from '../../../src/reader/types.ts';

const SQUARE: Point[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

describe('fitProjection', () => {
  it('leva os quatro cantos exatamente para o destino', () => {
    const target: Point[] = [
      [10, 12],
      [205, 30],
      [190, 180],
      [22, 160],
    ];
    const project = fitProjection(SQUARE, target);
    SQUARE.forEach(([x, y], i) => {
      const [u, v] = project!(x, y);
      expect(u).toBeCloseTo(target[i][0], 6);
      expect(v).toBeCloseTo(target[i][1], 6);
    });
  });

  it('absorve pequenos erros quando há mais de quatro pontos', () => {
    const grid = Array.from({ length: 25 }, (_, i): Point => [i % 5, Math.floor(i / 5)]);
    const noisy = grid.map(([x, y], i): Point => [100 * x + 50 + (i % 2 ? 1 : -1), 90 * y + 40]);
    const [u, v] = fitProjection(grid, noisy)!(2, 2);
    expect(Math.abs(u - 250)).toBeLessThan(1);
    expect(Math.abs(v - 220)).toBeLessThan(1);
  });

  it('devolve null quando os pontos não formam um plano', () => {
    expect(
      fitProjection(
        [
          [0, 0],
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        SQUARE,
      ),
    ).toBeNull();
  });
});

describe('rectify', () => {
  it('recorta só a região pedida', () => {
    const image = { width: 4, height: 4, data: Uint8Array.from({ length: 16 }, (_, i) => (i % 4 < 2 ? 10 : 90)) };
    const right = rectify(image, (x, y) => [x * 4, y * 4], { x0: 0.5, y0: 0, x1: 1, y1: 1 }, { width: 2, height: 4 });
    expect([...right.data]).toEqual(Array.from({ length: 8 }, () => 90));
  });
});
