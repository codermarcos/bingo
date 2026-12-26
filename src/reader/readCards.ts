import type { CardNumbers } from '../domain/card.ts';
import { type Cell, findCells, integralImage, type ThresholdOptions } from './cells.ts';
import { type GridReading, readLattice } from './gridReader.ts';
import { groupCells, type Lattice } from './lattice.ts';
import { readSeries } from './seriesReader.ts';
import type { DigitClassifier, Projection, Raster } from './types.ts';

export interface CardReading {
  numbers: CardNumbers;
  uncertain: boolean[];
  series: string;
  project: Projection;
}

/** Ajustes de contraste, do mais comum ao mais raro. Para no primeiro que serve. */
const THRESHOLDS: readonly ThresholdOptions[] = [
  { radius: 0.03, ratio: 0.86 },
  { radius: 0.02, ratio: 0.9 },
  { radius: 0.03, ratio: 0.76 },
  { radius: 0.06, ratio: 0.8 },
  { radius: 0.012, ratio: 0.93 },
];
const COMPLETE_GRID = 24;
/** Um grupo gigante não pode valer mais que várias cartelas de verdade. */
const MAX_COUNTED = 60;

function findLattices(image: Raster): Lattice[] {
  const sums = integralImage(image);
  let best: Lattice[] = [];
  let bestCount = 0;
  for (const options of THRESHOLDS) {
    const cells: Cell[] = findCells(image, sums, options);
    const lattices = groupCells(cells);
    const count = lattices.reduce((sum, { length }) => sum + Math.min(length, MAX_COUNTED), 0);
    if (count > bestCount) [best, bestCount] = [lattices, count];
    if (lattices.length > 0 && lattices.every(({ length }) => length >= COMPLETE_GRID)) break;
  }
  return best;
}

/** De cima para baixo e da esquerda para a direita. */
const byPosition = (height: number) => (a: GridReading, b: GridReading) => {
  const [ax, ay] = a.project(2.5, 2.5);
  const [bx, by] = b.project(2.5, 2.5);
  return Math.abs(ay - by) > height * 0.1 ? ay - by : ax - bx;
};

/** Encontra e lê todas as cartelas 5x5 de uma foto em tons de cinza. */
export function readCards(image: Raster, classify: DigitClassifier): CardReading[] {
  return findLattices(image)
    .flatMap((lattice) => readLattice(image, lattice, classify))
    .toSorted(byPosition(image.height))
    .map(({ cells, project }) => ({
      numbers: cells.map(({ number }) => number),
      uncertain: cells.map(({ uncertain }) => uncertain),
      series: readSeries(image, project, classify),
      project,
    }));
}
