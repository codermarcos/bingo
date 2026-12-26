import { describe, expect, it } from 'vitest';
import { toGray } from '../../../src/reader/photo.ts';
import { readCards } from '../../../src/reader/readCards.ts';
import type { Raster } from '../../../src/reader/types.ts';
import { SAMPLE_NUMBERS } from '../../support/cards.ts';
import { cardSize, classifyByHeight, createPaper, paintCard, paintRect } from './drawing.ts';

const OTHER = SAMPLE_NUMBERS.map((number) => (number === 5 ? 1 : number));
const read = (image: Raster) => readCards(image, classifyByHeight);

describe('readCards', () => {
  it('lê os 24 números sem dúvida', () => {
    const image = createPaper(700, 700);
    paintCard(image, 50, 60, SAMPLE_NUMBERS);
    const [card, ...others] = read(image);
    expect(others).toHaveLength(0);
    expect(card.numbers).toEqual(SAMPLE_NUMBERS);
    expect(card.uncertain).not.toContain(true);
    expect(card.series).toBe('');
  });

  it('separa duas cartelas da mesma foto, na ordem em que aparecem', () => {
    const image = createPaper(2 * cardSize.width + 200, 660);
    paintCard(image, 40, 50, SAMPLE_NUMBERS);
    paintCard(image, cardSize.width + 140, 50, OTHER);
    expect(read(image).map(({ numbers }) => numbers)).toEqual([SAMPLE_NUMBERS, OTHER]);
  });

  it('deixa em branco e marca como duvidosa a casa rabiscada', () => {
    const image = createPaper(700, 700);
    paintCard(image, 50, 60, SAMPLE_NUMBERS);
    paintRect(image, [60, 70, 90, 80]);
    const [card] = read(image);
    expect(card.numbers[0]).toBeNull();
    expect(card.uncertain[0]).toBe(true);
    expect(card.numbers.slice(1)).toEqual(SAMPLE_NUMBERS.slice(1));
  });

  it('não inventa cartela em foto vazia ou incompleta', () => {
    const image = createPaper(700, 700);
    expect(read(image)).toEqual([]);
    paintCard(image, 50, 60, SAMPLE_NUMBERS);
    paintRect(image, [0, 280, 700, 420], 220);
    expect(read(image)).toEqual([]);
  });
});

describe('toGray', () => {
  it('apaga marca-texto e mantém a tinta preta', () => {
    const pixels = Uint8ClampedArray.of(30, 28, 32, 255, 120, 230, 60, 255, 250, 250, 248, 255);
    expect([...toGray({ data: pixels, width: 3, height: 1 }).data]).toEqual([32, 255, 250]);
  });
});
