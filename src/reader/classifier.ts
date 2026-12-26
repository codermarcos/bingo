import { boxHeight, boxWidth } from './boxes.ts';
import { createState, forward, INPUT_SIZE, type NetworkWeights } from './network.ts';
import { sampleOrZero } from './raster.ts';
import type { Box, DigitClassifier, DigitScores, Raster } from './types.ts';

const DIGIT_HEIGHT = 20;
const DIGIT_MAX_WIDTH = 22;

const isNear = (box: Box, x: number, y: number) =>
  x >= box.x0 - 1 && x <= box.x1 + 1 && y >= box.y0 - 1 && y <= box.y1 + 1;

/** Centraliza o dígito em 24x24, com altura fixa. O treino usa este mesmo preparo. */
export function normalizeDigit(ink: Raster, box: Box): Float32Array {
  const scale = Math.max(boxHeight(box) / DIGIT_HEIGHT, boxWidth(box) / DIGIT_MAX_WIDTH);
  const steps = Math.max(1, Math.ceil(scale));
  const centerX = (box.x0 + box.x1 + 1) / 2;
  const centerY = (box.y0 + box.y1 + 1) / 2;
  const toSource = (center: number, cell: number, step: number) =>
    center + (cell + (step + 0.5) / steps - INPUT_SIZE / 2) * scale - 0.5;

  const average = (row: number, col: number) => {
    let sum = 0;
    for (let step = 0; step < steps * steps; step++) {
      const x = toSource(centerX, col, step % steps);
      const y = toSource(centerY, row, Math.floor(step / steps));
      if (isNear(box, x, y)) sum += sampleOrZero(ink, x, y);
    }
    return sum / (steps * steps);
  };
  return Float32Array.from({ length: INPUT_SIZE ** 2 }, (_, i) => average(Math.floor(i / INPUT_SIZE), i % INPUT_SIZE));
}

export function createDigitClassifier(weights: NetworkWeights): DigitClassifier {
  const state = createState();
  return (ink, box) => Array.from(forward(weights, normalizeDigit(ink, box), state), (p) => Math.log(p + 1e-6));
}

export const mostLikely = (scores: DigitScores): number => scores.indexOf(Math.max(...scores));
