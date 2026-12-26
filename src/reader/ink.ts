import type { Raster } from './types.ts';

const PAPER_RADIUS = 0.2;
const DARKEST_SHARE = 0.015;
const MIN_CONTRAST = 0.25;

interface Line {
  start: number;
  step: number;
  length: number;
}

/** Troca cada ponto da linha pelo maior valor em volta dele. */
function maxAlong(source: ArrayLike<number>, target: Float32Array, { start, step, length }: Line, radius: number) {
  for (let i = 0; i < length; i++) {
    let max = 0;
    const last = Math.min(length - 1, i + radius);
    for (let j = Math.max(0, i - radius); j <= last; j++) max = Math.max(max, source[start + j * step]);
    target[start + i * step] = max;
  }
}

/** Claridade do papel em volta de cada pixel, para descontar sombra e luz desigual. */
function paperLevel({ data, width, height }: Raster): Float32Array {
  const radius = Math.max(4, Math.round(height * PAPER_RADIUS));
  const rows = new Float32Array(data.length);
  const paper = new Float32Array(data.length);
  for (let y = 0; y < height; y++) maxAlong(data, rows, { start: y * width, step: 1, length: width }, radius);
  for (let x = 0; x < width; x++) maxAlong(rows, paper, { start: x, step: width, length: height }, radius);
  return paper;
}

/** Quão escura é a tinta mais forte do recorte, ignorando pontos isolados. */
function darkestLevel(darkness: Float32Array): number {
  const histogram = new Uint32Array(101);
  for (const value of darkness) histogram[Math.round(value * 100)]++;
  let level = 100;
  let seen = histogram[level];
  while (level > 20 && seen < darkness.length * DARKEST_SHARE) seen += histogram[--level];
  return Math.max(MIN_CONTRAST, level / 100);
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Troca tons de cinza por tinta: 0 é papel e 1 é o preto mais forte do recorte. */
export function toInk(gray: Raster): Raster {
  const paper = paperLevel(gray);
  const ink = paper.map((level, i) => clamp01(1 - gray.data[i] / (level || 1)));
  const darkest = darkestLevel(ink);
  return { ...gray, data: ink.map((value) => clamp01((value / darkest - 0.18) / 0.72)) };
}
