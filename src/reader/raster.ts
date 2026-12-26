import type { Raster } from './types.ts';

/** Valor entre pixels vizinhos. Fora da imagem conta como zero. */
export function sampleOrZero(image: Raster, x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const right = x - left;
  const bottom = y - top;
  const pixel = (px: number, py: number) =>
    px < 0 || py < 0 || px >= image.width || py >= image.height ? 0 : image.data[py * image.width + px];
  return (
    (pixel(left, top) * (1 - right) + pixel(left + 1, top) * right) * (1 - bottom) +
    (pixel(left, top + 1) * (1 - right) + pixel(left + 1, top + 1) * right) * bottom
  );
}

/** Valor entre pixels vizinhos. Fora da imagem repete a borda. */
export function sampleClamped(image: Raster, x: number, y: number): number {
  const { data, width, height } = image;
  const cx = Math.min(width - 2, Math.max(0, x));
  const cy = Math.min(height - 2, Math.max(0, y));
  const left = Math.floor(cx);
  const top = Math.floor(cy);
  const right = cx - left;
  const bottom = cy - top;
  const at = top * width + left;
  return (
    (data[at] * (1 - right) + data[at + 1] * right) * (1 - bottom) +
    (data[at + width] * (1 - right) + data[at + width + 1] * right) * bottom
  );
}
