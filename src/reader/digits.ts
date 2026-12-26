import { boxFill, boxHeight, boxWidth, findBoxes, mergeBoxes } from './boxes.ts';
import type { Box, Raster, Size } from './types.ts';

const INK_THRESHOLD = 0.45;
const SPLIT_TOLERANCE = 0.35;

const touchesEdge = (box: Box, { width, height }: Size) =>
  box.x0 <= 1 || box.y0 <= 1 || box.x1 >= width - 2 || box.y1 >= height - 2;

function isFrameRemnant(box: Box, size: Size): boolean {
  const thin = boxWidth(box) < size.width * 0.12 || boxHeight(box) < size.height * 0.15;
  return touchesEdge(box, size) && (thin || boxFill(box) < 0.25);
}

function isSameDigit(a: Box, b: Box, size: Size): boolean {
  const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 1;
  const stacked = overlap > 0.5 * Math.min(boxWidth(a), boxWidth(b));
  return stacked && boxHeight(mergeBoxes(a, b)) < size.height * 0.85;
}

/** Une os pedaços de um dígito de traço fino que se partiu na foto. */
function joinPieces(boxes: readonly Box[], size: Size): Box[] {
  const joined: Box[] = [];
  for (const box of boxes) {
    let current = box;
    let match = joined.findIndex((other) => isSameDigit(other, current, size));
    while (match >= 0) {
      current = mergeBoxes(current, joined.splice(match, 1)[0]);
      match = joined.findIndex((other) => isSameDigit(other, current, size));
    }
    joined.push(current);
  }
  return joined;
}

/** Encontra os dígitos de uma casa, da esquerda para a direita. */
export function findDigits(ink: Raster): Box[] {
  const minArea = ink.width * ink.height * 0.0012;
  const candidates = findBoxes(ink, INK_THRESHOLD).filter((box) => box.area > minArea && !isFrameRemnant(box, ink));
  const boxes = joinPieces(candidates, ink);
  const tallest = Math.max(0, ...boxes.map(boxHeight));
  const minHeight = Math.max(0.6 * tallest, 0.22 * ink.height);
  return boxes
    .filter((box) => boxHeight(box) > minHeight && boxHeight(box) < 0.95 * ink.height)
    .toSorted((a, b) => a.x0 - b.x0);
}

function columnInk(ink: Raster, box: Box, x: number): number {
  let sum = 0;
  for (let y = box.y0; y <= box.y1; y++) sum += ink.data[y * ink.width + x];
  return sum;
}

function lightestColumn(ink: Raster, box: Box, from: number, to: number): number {
  let best = from;
  let least = Infinity;
  for (let x = from; x <= to; x++) {
    const sum = columnInk(ink, box, x);
    if (sum < least) [least, best] = [sum, x];
  }
  return best;
}

/** Separa dígitos encostados, cortando onde há menos tinta. */
export function splitDigits(ink: Raster, box: Box, count: number): Box[] {
  const parts: Box[] = [];
  let start = box.x0;
  for (let left = count; left > 1; left--) {
    const digit = (box.x1 - start + 1) / left;
    const target = start + digit;
    const slack = digit * SPLIT_TOLERANCE;
    const cut = lightestColumn(ink, box, Math.round(target - slack), Math.round(target + slack));
    parts.push({ ...box, x0: start, x1: cut - 1 });
    start = cut + 1;
  }
  return [...parts, { ...box, x0: start }];
}
