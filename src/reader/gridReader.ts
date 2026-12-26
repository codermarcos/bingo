import { CARD_SIZE, CELL_COUNT, FREE_CELL } from '../domain/card.ts';
import { type CellReading, type CellResult, readCell, resolveColumn } from './cellReader.ts';
import { distance, fitProjection, rectify } from './geometry.ts';
import { type Lattice, MIN_CELLS } from './lattice.ts';
import type { DigitClassifier, Point, Projection, Quad, Raster } from './types.ts';

const CELL_IMAGE = { width: 88, height: 80 };
const OWN_CROP = { x0: 0.02, y0: 0.02, x1: 0.98, y1: 0.98 };
const GRID_MARGIN = 0.06;
const MAX_CORNER_DRIFT = 0.19;
const MIN_READ = 12;
const MAX_UNCERTAIN = 14;
const UNIT_SQUARE: Quad = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export interface GridReading {
  cells: CellResult[];
  project: Projection;
  score: number;
}

interface Origin {
  row: number;
  col: number;
}
interface Candidate extends GridReading {
  origin: Origin;
}
interface Slot {
  index: number;
  corners: Quad;
  center: Point;
}

/** Gira a posição e os cantos em 90 graus, para ler fotos tiradas de lado. */
function rotate({ row, col, corners }: { row: number; col: number; corners: Quad }) {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  return { row: CARD_SIZE - 1 - col, col: row, corners: [bottomLeft, topLeft, topRight, bottomRight] as Quad };
}

const isInWindow = (origin: Origin) => (position: Origin) =>
  position.row >= origin.row &&
  position.row < origin.row + CARD_SIZE &&
  position.col >= origin.col &&
  position.col < origin.col + CARD_SIZE;

function slotsOf(lattice: Lattice, origin: Origin, quarterTurns: number): Slot[] {
  return lattice.filter(isInWindow(origin)).map(({ row, col, cell }) => {
    let placed = { row: row - origin.row, col: col - origin.col, corners: cell.corners };
    for (let turn = 0; turn < quarterTurns; turn++) placed = rotate(placed);
    return { index: placed.row * CARD_SIZE + placed.col, corners: placed.corners, center: cell.center };
  });
}

const cellPosition = (index: number) => ({ row: Math.floor(index / CARD_SIZE), col: index % CARD_SIZE });

/** Um dedo, dobra ou rabisco pode deformar a casa. Nesse caso vale a grade inteira. */
function isInPlace({ index, corners }: Slot, project: Projection): boolean {
  const { row, col } = cellPosition(index);
  const expected = UNIT_SQUARE.map(([x, y]) => project(col + x, row + y));
  const limit = distance(expected[0], expected[1]) * MAX_CORNER_DRIFT;
  return expected.every((corner, i) => distance(corner, corners[i]) <= limit);
}

function cropCell(image: Raster, index: number, slot: Slot | undefined, project: Projection): Raster {
  const own = slot && isInPlace(slot, project) ? fitProjection(UNIT_SQUARE, slot.corners) : null;
  if (own) return rectify(image, own, OWN_CROP, CELL_IMAGE);
  const { row, col } = cellPosition(index);
  const region = { x0: col + GRID_MARGIN, y0: row + GRID_MARGIN, x1: col + 1 - GRID_MARGIN, y1: row + 1 - GRID_MARGIN };
  return rectify(image, project, region, CELL_IMAGE);
}

function resolveCells(readings: ReadonlyMap<number, CellReading>) {
  const cells: CellResult[] = Array.from({ length: CELL_COUNT }, () => ({ number: null, uncertain: false }));
  let score = 0;
  for (let col = 0; col < CARD_SIZE; col++) {
    const indexes = [...readings.keys()].filter((index) => index % CARD_SIZE === col);
    const column = resolveColumn(
      indexes.map((index) => readings.get(index)!),
      col,
    );
    indexes.forEach((index, i) => (cells[index] = column.cells[i]));
    score += column.score;
  }
  return { cells, score };
}

function readSlots(image: Raster, slots: readonly Slot[], classify: DigitClassifier): GridReading | null {
  const project = fitProjection(
    slots.map(({ index }) => [cellPosition(index).col + 0.5, cellPosition(index).row + 0.5]),
    slots.map(({ center }) => center),
  );
  if (!project) return null;
  const readings = new Map<number, CellReading>();
  for (let index = 0; index < CELL_COUNT; index++) {
    if (index === FREE_CELL) continue;
    const slot = slots.find((candidate) => candidate.index === index);
    readings.set(index, readCell(cropCell(image, index, slot, project), classify));
  }
  return { ...resolveCells(readings), project };
}

function windowStarts(values: readonly number[]): number[] {
  const first = Math.min(...values);
  const count = Math.max(...values) - CARD_SIZE + 2 - first;
  return Array.from({ length: Math.max(0, count) }, (_, i) => first + i);
}

/** Todas as janelas 5x5 possíveis. A linha com as letras B I N G O gera mais de uma. */
function origins(lattice: Lattice): Origin[] {
  const cols = windowStarts(lattice.map(({ col }) => col));
  return windowStarts(lattice.map(({ row }) => row))
    .flatMap((row) => cols.map((col) => ({ row, col })))
    .filter((origin) => lattice.filter(isInWindow(origin)).length >= MIN_CELLS);
}

const isLegible = ({ cells }: GridReading) =>
  cells.filter(({ number }) => number !== null).length >= MIN_READ &&
  cells.filter(({ uncertain }) => uncertain).length <= MAX_UNCERTAIN;

const overlaps = (a: Origin, b: Origin) => Math.abs(a.row - b.row) < CARD_SIZE && Math.abs(a.col - b.col) < CARD_SIZE;

/** Lê as cartelas de um grupo, testando as quatro orientações da foto. */
export function readLattice(image: Raster, lattice: Lattice, classify: DigitClassifier): GridReading[] {
  const candidates = origins(lattice).flatMap((origin) =>
    [0, 1, 2, 3].flatMap((turns): Candidate[] => {
      const reading = readSlots(image, slotsOf(lattice, origin, turns), classify);
      return reading ? [{ ...reading, origin }] : [];
    }),
  );
  const accepted: Candidate[] = [];
  for (const candidate of candidates.toSorted((a, b) => b.score - a.score)) {
    const isNew = accepted.every(({ origin }) => !overlaps(origin, candidate.origin));
    if (isNew && isLegible(candidate)) accepted.push(candidate);
  }
  return accepted;
}
