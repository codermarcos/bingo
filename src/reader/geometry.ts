import { sampleClamped } from './raster.ts';
import type { Point, Projection, Raster, Size } from './types.ts';

const UNKNOWNS = 8;

/** Resolve o sistema linear por eliminação de Gauss com troca de linhas. */
function solve(matrix: Float64Array[]): number[] | null {
  for (let col = 0; col < UNKNOWNS; col++) {
    const rows = matrix.map((row, i) => (i < col ? -1 : Math.abs(row[col])));
    const pivot = rows.indexOf(Math.max(...rows));
    [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
    if (Math.abs(matrix[col][col]) < 1e-12) return null;
    for (const row of matrix) if (row !== matrix[col]) eliminate(row, matrix[col], col);
  }
  return matrix.map((row, i) => row[UNKNOWNS] / row[i]);
}

function eliminate(row: Float64Array, pivot: Float64Array, col: number) {
  const factor = row[col] / pivot[col];
  for (let i = col; i <= UNKNOWNS; i++) row[i] -= factor * pivot[i];
}

/** Perspectiva que melhor leva `from` a `to`. Precisa de 4 pontos ou mais. */
export function fitProjection(from: readonly Point[], to: readonly Point[]): Projection | null {
  const normal = Array.from({ length: UNKNOWNS }, () => new Float64Array(UNKNOWNS + 1));
  const addEquation = (terms: number[], result: number) => {
    normal.forEach((row, i) => {
      terms.forEach((term, j) => (row[j] += terms[i] * term));
      row[UNKNOWNS] += terms[i] * result;
    });
  };
  from.forEach(([x, y], i) => {
    const [u, v] = to[i];
    addEquation([x, y, 1, 0, 0, 0, -u * x, -u * y], u);
    addEquation([0, 0, 0, x, y, 1, -v * x, -v * y], v);
  });
  const h = solve(normal);
  if (!h) return null;
  return (x, y) => {
    const depth = h[6] * x + h[7] * y + 1;
    return [(h[0] * x + h[1] * y + h[2]) / depth, (h[3] * x + h[4] * y + h[5]) / depth];
  };
}

export interface Region {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Recorta uma região da foto e a devolve reta, como se vista de frente. */
export function rectify(image: Raster, project: Projection, region: Region, size: Size): Raster {
  const data = new Float32Array(size.width * size.height);
  for (let i = 0; i < data.length; i++) {
    const col = i % size.width;
    const row = (i - col) / size.width;
    const [x, y] = project(
      region.x0 + ((col + 0.5) / size.width) * (region.x1 - region.x0),
      region.y0 + ((row + 0.5) / size.height) * (region.y1 - region.y0),
    );
    data[i] = sampleClamped(image, x - 0.5, y - 0.5);
  }
  return { ...size, data };
}

export const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
