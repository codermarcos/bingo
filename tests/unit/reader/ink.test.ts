import { describe, expect, it } from 'vitest';
import { toInk } from '../../../src/reader/ink.ts';
import { createPaper, paintRect } from './drawing.ts';

describe('toInk', () => {
  it('separa papel e tinta mesmo com metade da casa na sombra', () => {
    const image = createPaper(80, 80);
    paintRect(image, [15, 20, 10, 40]);
    paintRect(image, [55, 20, 10, 40]);
    for (let i = 0; i < image.data.length; i++) if (i % 80 > 40) image.data[i] *= 0.5;
    const { data } = toInk(image);
    expect(data[40 * 80 + 20]).toBeGreaterThan(0.9);
    expect(data[40 * 80 + 60]).toBeGreaterThan(0.9);
    expect(data[5 * 80 + 5]).toBe(0);
    expect(data[5 * 80 + 75]).toBe(0);
  });

  it('não inventa tinta em papel limpo', () => {
    expect(Math.max(...toInk(createPaper(40, 40)).data)).toBe(0);
  });
});
