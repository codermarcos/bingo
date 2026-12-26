import type { Box, Raster } from './types.ts';

export const boxWidth = (box: Box) => box.x1 - box.x0 + 1;
export const boxHeight = (box: Box) => box.y1 - box.y0 + 1;
/** Parte do retângulo que tem tinta. Uma sobra de moldura fica quase vazia. */
export const boxFill = (box: Box) => box.area / (boxWidth(box) * boxHeight(box));

export const mergeBoxes = (a: Box, b: Box): Box => ({
  x0: Math.min(a.x0, b.x0),
  y0: Math.min(a.y0, b.y0),
  x1: Math.max(a.x1, b.x1),
  y1: Math.max(a.y1, b.y1),
  area: a.area + b.area,
});

const NEIGHBORS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const));

function fillBox(ink: Raster, start: number, pending: Uint8Array): Box {
  const { width, height } = ink;
  let box: Box = { x0: width, y0: height, x1: 0, y1: 0, area: 0 };
  const stack = [start];
  pending[start] = 0;
  while (stack.length > 0) {
    const at = stack.pop()!;
    const x = at % width;
    const y = (at - x) / width;
    box = mergeBoxes(box, { x0: x, y0: y, x1: x, y1: y, area: 1 });
    for (const [dx, dy] of NEIGHBORS) {
      const next = (y + dy) * width + x + dx;
      const inside = x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height;
      if (!inside || !pending[next]) continue;
      pending[next] = 0;
      stack.push(next);
    }
  }
  return box;
}

/** Separa cada mancha de tinta contínua, contando também as diagonais. */
export function findBoxes(ink: Raster, threshold: number): Box[] {
  const pending = Uint8Array.from(ink.data, (value) => (value > threshold ? 1 : 0));
  const boxes: Box[] = [];
  for (let at = 0; at < pending.length; at++) if (pending[at]) boxes.push(fillBox(ink, at, pending));
  return boxes;
}
