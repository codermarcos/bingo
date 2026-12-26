import type { Point, Quad, Raster, Size } from './types.ts';

/** Uma casa da cartela: área clara cercada pela linha escura da grade. */
export interface Cell {
  corners: Quad;
  center: Point;
  /** Vetor que vai de um lado ao outro da casa, seguindo a linha. */
  across: Point;
  /** Vetor que vai de cima até embaixo da casa, seguindo a coluna. */
  down: Point;
  area: number;
}

export interface ThresholdOptions {
  /** Raio da vizinhança, como parte do maior lado da foto. */
  radius: number;
  /** Quanto da claridade média um pixel precisa ter para contar como papel. */
  ratio: number;
}

/** Soma acumulada, que dá a média de qualquer retângulo em tempo constante. */
export function integralImage({ data, width, height }: Raster): Float64Array {
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += data[y * width + x];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  return sums;
}

/** Marca os pixels de papel. A borda fica de fora e serve de parede no preenchimento. */
function paperMask(image: Raster, sums: Float64Array, options: ThresholdOptions): Uint8Array {
  const { data, width, height } = image;
  const radius = Math.round(Math.max(width, height) * options.radius);
  const stride = width + 1;
  const mask = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 1; x < width - 1; x++) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const sum =
        sums[bottom * stride + right] -
        sums[top * stride + right] -
        sums[bottom * stride + left] +
        sums[top * stride + left];
      const mean = sum / ((bottom - top) * (right - left));
      mask[y * width + x] = data[y * width + x] > options.ratio * mean ? 1 : 0;
    }
  }
  return mask;
}

/** Área clara contínua e seus pontos mais extremos nas duas diagonais. */
class PaperRegion {
  area = 0;
  minX = Infinity;
  minY = Infinity;
  maxX = 0;
  maxY = 0;
  private readonly reach = [-Infinity, -Infinity, -Infinity, -Infinity];
  private readonly extremes: [Point, Point, Point, Point] = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];

  add(x: number, y: number) {
    this.area++;
    this.minX = Math.min(this.minX, x);
    this.minY = Math.min(this.minY, y);
    this.maxX = Math.max(this.maxX, x);
    this.maxY = Math.max(this.maxY, y);
    this.stretch(0, -x - y, x, y);
    this.stretch(1, x - y, x + 1, y);
    this.stretch(2, x + y, x + 1, y + 1);
    this.stretch(3, y - x, x, y + 1);
  }

  get corners(): Quad {
    return this.extremes;
  }

  private stretch(corner: number, reach: number, x: number, y: number) {
    if (reach <= this.reach[corner]) return;
    this.reach[corner] = reach;
    this.extremes[corner] = [x, y];
  }
}

function fillRegion(mask: Uint8Array, width: number, start: number, queue: Int32Array): PaperRegion {
  const region = new PaperRegion();
  let end = 0;
  const visit = (at: number) => {
    if (!mask[at]) return;
    mask[at] = 0;
    queue[end++] = at;
  };
  visit(start);
  for (let next = 0; next < end; next++) {
    const at = queue[next];
    const x = at % width;
    region.add(x, (at - x) / width);
    visit(at - 1);
    visit(at + 1);
    visit(at - width);
    visit(at + width);
  }
  return region;
}

const midEdge = (from: Point, to: Point, from2: Point, to2: Point): Point => [
  (to[0] - from[0] + to2[0] - from2[0]) / 2,
  (to[1] - from[1] + to2[1] - from2[1]) / 2,
];

function quadArea(quad: Quad): number {
  return quad.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = quad[(i + 1) % 4];
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);
}

function hasCellSize({ minX, minY, maxX, maxY }: PaperRegion, { width, height }: Size): boolean {
  const side = Math.max(width, height);
  const fits = (length: number) => length >= side * 0.012 && length <= side * 0.3;
  const inside = minX > 1 && minY > 1 && maxX < width - 2 && maxY < height - 2;
  return inside && fits(maxX - minX) && fits(maxY - minY);
}

function toCell(region: PaperRegion): Cell | null {
  const { corners } = region;
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  const area = quadArea(corners);
  const isFilled = area >= 60 && region.area >= area * 0.4 && region.area <= area * 1.5;
  if (!isFilled) return null;
  const across = midEdge(topLeft, topRight, bottomLeft, bottomRight);
  const down = midEdge(topLeft, bottomLeft, topRight, bottomRight);
  const aspect = Math.hypot(...across) / Math.hypot(...down);
  if (aspect > 2.6 || aspect < 1 / 2.6) return null;
  const mean = (axis: 0 | 1) => corners.reduce((sum, corner) => sum + corner[axis], 0) / 4;
  return { corners, center: [mean(0), mean(1)], across, down, area };
}

/** Procura na foto toda as áreas que podem ser casas de cartela. */
export function findCells(image: Raster, sums: Float64Array, options: ThresholdOptions): Cell[] {
  const mask = paperMask(image, sums, options);
  const queue = new Int32Array(mask.length);
  const cells: Cell[] = [];
  for (let at = 0; at < mask.length; at++) {
    if (!mask[at]) continue;
    const region = fillRegion(mask, image.width, at, queue);
    const cell = hasCellSize(region, image) ? toCell(region) : null;
    if (cell) cells.push(cell);
  }
  return cells;
}
