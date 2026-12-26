import { boxFill, boxHeight, boxWidth, findBoxes } from './boxes.ts';
import { mostLikely } from './classifier.ts';
import { splitDigits } from './digits.ts';
import { rectify } from './geometry.ts';
import { toInk } from './ink.ts';
import type { Box, DigitClassifier, Projection, Raster } from './types.ts';

const SIZE = { width: 300, height: 110 };
/** Faixa logo abaixo da coluna B, onde a série costuma ser impressa. */
const REGION = { x0: 0, y0: 4.93, x1: 2, y1: 5.77 };
const BASELINE = 5.35;
/** Texto reto e itálico. */
const SLANTS = [0, 0.2];
const DIGIT_ASPECT = 0.58;
const MIN_DIGIT_SCORE = -1.2;
const MIN_AVERAGE = -0.5;

const isPlausible = (box: Box) =>
  boxHeight(box) > SIZE.height * 0.15 &&
  boxHeight(box) < SIZE.height * 0.7 &&
  box.x0 > 1 &&
  box.y0 > 1 &&
  boxWidth(box) < boxHeight(box) * 4 &&
  boxFill(box) > 0.22;

const continues = (previous: Box, next: Box) =>
  next.x0 - previous.x1 <= boxHeight(previous) && Math.abs(next.y1 - previous.y1) <= boxHeight(previous) * 0.35;

/** Fica só com o primeiro número da faixa: para no primeiro espaço ou desnível. */
function firstRun(boxes: readonly Box[]): Box[] {
  const end = boxes.findIndex((box, i) => i > 0 && !continues(boxes[i - 1], box));
  return end < 0 ? [...boxes] : boxes.slice(0, end);
}

function readSlanted(image: Raster, project: Projection, slant: number, classify: DigitClassifier) {
  const straighten: Projection = (x, y) => project(x + slant * (BASELINE - y), y);
  const ink = toInk(rectify(image, straighten, REGION, SIZE));
  const boxes = findBoxes(ink, 0.5)
    .filter(isPlausible)
    .toSorted((a, b) => a.x0 - b.x0);
  const digits = firstRun(boxes).flatMap((box) =>
    splitDigits(ink, box, Math.max(1, Math.round(boxWidth(box) / boxHeight(box) / DIGIT_ASPECT))),
  );
  const scores = digits.map((box) => classify(ink, box));
  const unreadable = scores.findIndex((digit) => Math.max(...digit) < MIN_DIGIT_SCORE);
  const read = unreadable < 0 ? scores : scores.slice(0, unreadable);
  const average = read.reduce((sum, digit) => sum + Math.max(...digit), 0) / read.length;
  return { text: read.map(mostLikely).join(''), average };
}

/** Lê o número de série impresso abaixo da cartela. Na dúvida, devolve vazio. */
export function readSeries(image: Raster, project: Projection, classify: DigitClassifier): string {
  const [best] = SLANTS.map((slant) => readSlanted(image, project, slant, classify))
    .filter(({ text, average }) => text.length > 1 && text.length < 8 && average > MIN_AVERAGE)
    .toSorted((a, b) => b.average - a.average);
  return best?.text ?? '';
}
