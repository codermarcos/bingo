import { describe, expect, it } from 'vitest';
import { boxFill, boxWidth, findBoxes } from '../../../src/reader/boxes.ts';
import { findDigits, splitDigits } from '../../../src/reader/digits.ts';
import type { Raster } from '../../../src/reader/types.ts';
import { paintRect } from './drawing.ts';

const blank = (): Raster => ({ width: 88, height: 80, data: new Float32Array(88 * 80) });

describe('findBoxes', () => {
  it('une pixels que se tocam só na diagonal', () => {
    const ink = { width: 3, height: 3, data: Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1) };
    const [box, ...others] = findBoxes(ink, 0.5);
    expect(others).toHaveLength(0);
    expect(box).toEqual({ x0: 0, y0: 0, x1: 2, y1: 2, area: 3 });
    expect(boxFill(box)).toBeCloseTo(1 / 3);
  });
});

describe('findDigits', () => {
  it('devolve os dígitos da esquerda para a direita e ignora ruído', () => {
    const ink = blank();
    paintRect(ink, [50, 20, 20, 40], 1);
    paintRect(ink, [18, 20, 20, 40], 1);
    paintRect(ink, [5, 5, 2, 2], 1);
    expect(findDigits(ink).map(({ x0 }) => x0)).toEqual([18, 50]);
  });

  it('junta um dígito que se partiu em dois pedaços', () => {
    const ink = blank();
    paintRect(ink, [30, 15, 20, 24], 1);
    paintRect(ink, [30, 41, 20, 24], 1);
    expect(findDigits(ink)).toHaveLength(1);
  });

  it('descarta sobras da moldura encostadas na borda', () => {
    const ink = blank();
    paintRect(ink, [0, 0, 4, 80], 1);
    paintRect(ink, [34, 20, 20, 40], 1);
    expect(findDigits(ink).map(({ x0 }) => x0)).toEqual([34]);
  });

  it('não acha nada em uma casa vazia', () => {
    expect(findDigits(blank())).toEqual([]);
  });
});

describe('splitDigits', () => {
  it('corta dígitos encostados onde há menos tinta', () => {
    const ink = blank();
    paintRect(ink, [10, 20, 22, 40], 1);
    paintRect(ink, [32, 38, 2, 3], 1);
    paintRect(ink, [34, 20, 22, 40], 1);
    const [box] = findDigits(ink);
    const parts = splitDigits(ink, box, 2);
    expect(parts).toHaveLength(2);
    expect(parts.map(boxWidth).every((width) => Math.abs(width - 22) <= 1)).toBe(true);
  });
});
