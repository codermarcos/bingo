import type { Cell } from './cells.ts';
import { distance } from './geometry.ts';
import type { Point } from './types.ts';

interface PlacedCell {
  row: number;
  col: number;
  cell: Cell;
}

/** Casas vizinhas já com a posição de linha e coluna, a partir de uma origem qualquer. */
export type Lattice = readonly PlacedCell[];

export const MIN_CELLS = 15;
/** Distância entre centros vizinhos, em tamanhos de casa: conta o vão entre elas. */
const SPACING = 1.08;
const TOLERANCE = 0.33;

const DIRECTIONS = [
  { row: 0, col: 1, axis: 'across' },
  { row: 0, col: -1, axis: 'across' },
  { row: 1, col: 0, axis: 'down' },
  { row: -1, col: 0, axis: 'down' },
] as const;

function closestTo(point: Point, reference: Cell, candidates: Iterable<Cell>): Cell | null {
  let limit = TOLERANCE * Math.min(Math.hypot(...reference.across), Math.hypot(...reference.down));
  let closest: Cell | null = null;
  for (const cell of candidates) {
    const ratio = cell.area / reference.area;
    const gap = distance(cell.center, point);
    if (ratio < 0.5 || ratio > 2 || gap >= limit) continue;
    limit = gap;
    closest = cell;
  }
  return closest;
}

function growFrom(seed: Cell, free: Set<Cell>): Lattice {
  const placed: PlacedCell[] = [{ row: 0, col: 0, cell: seed }];
  const taken = new Set(['0,0']);
  for (const { row, col, cell } of placed) {
    for (const direction of DIRECTIONS) {
      const next = { row: row + direction.row, col: col + direction.col };
      const key = `${next.row},${next.col}`;
      if (taken.has(key)) continue;
      const step = (direction.row + direction.col) * SPACING;
      const axis = cell[direction.axis];
      const expected: Point = [cell.center[0] + axis[0] * step, cell.center[1] + axis[1] * step];
      const neighbor = closestTo(expected, cell, free);
      if (!neighbor) continue;
      free.delete(neighbor);
      taken.add(key);
      placed.push({ ...next, cell: neighbor });
    }
  }
  return placed;
}

/** Agrupa as casas em grades, andando de vizinha em vizinha. */
export function groupCells(cells: readonly Cell[]): Lattice[] {
  const free = new Set(cells);
  const lattices: Lattice[] = [];
  for (const seed of cells) {
    if (!free.delete(seed)) continue;
    const lattice = growFrom(seed, free);
    if (lattice.length >= MIN_CELLS) lattices.push(lattice);
  }
  return lattices;
}
