import { boxHeight } from '../../../src/reader/boxes.ts';
import type { DigitClassifier, Raster } from '../../../src/reader/types.ts';

/*
 * Cartelas de mentira para testar o leitor sem fonte nem rede neural: cada dígito
 * é um bloco preto cuja altura indica o valor, e o classificador só mede a altura.
 */
const PAPER = 220;
const INK = 20;
const CELL = { width: 110, height: 100 };
const GAP = 8;
const BASE_HEIGHT = 40;
const STEP = 3;

export function createPaper(width: number, height: number): Raster {
  return { width, height, data: new Uint8Array(width * height).fill(PAPER) };
}

type Rect = readonly [x: number, y: number, width: number, height: number];

export function paintRect(image: Raster, [x, y, width, height]: Rect, value = INK) {
  for (let row = y; row < y + height; row++)
    image.data.fill(value, row * image.width + x, row * image.width + x + width);
}

function paintDigits(image: Raster, x: number, y: number, number: number) {
  const digits = String(number).split('');
  digits.forEach((digit, i) => {
    const height = BASE_HEIGHT + Number(digit) * STEP;
    const left = x + CELL.width / 2 + (i - digits.length / 2) * 32 + 4;
    paintRect(image, [left, y + Math.round((CELL.height - height) / 2), 22, height]);
  });
}

export function paintCard(image: Raster, left: number, top: number, numbers: readonly (number | null)[]) {
  numbers.forEach((number, i) => {
    const x = left + (i % 5) * (CELL.width + GAP);
    const y = top + Math.floor(i / 5) * (CELL.height + GAP);
    paintRect(image, [x, y, CELL.width, CELL.height]);
    paintRect(image, [x + 3, y + 3, CELL.width - 6, CELL.height - 6], PAPER);
    if (number !== null) paintDigits(image, x, y, number);
  });
}

export const cardSize = { width: 5 * (CELL.width + GAP), height: 5 * (CELL.height + GAP) };

/** O recorte de cada casa tem 80 pixels de altura para 94 pixels de miolo, menos a margem. */
const CROP_SCALE = 80 / ((CELL.height - 6) * 0.96);

export const classifyByHeight: DigitClassifier = (_, box) => {
  const value = Math.round((boxHeight(box) / CROP_SCALE - BASE_HEIGHT) / STEP);
  return Array.from({ length: 10 }, (_unused, digit) => -4 * Math.abs(digit - value));
};
