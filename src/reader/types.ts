export type Point = readonly [x: number, y: number];

/** Quatro cantos em sentido horário, a partir do superior esquerdo. */
export type Quad = readonly [Point, Point, Point, Point];

export interface Size {
  width: number;
  height: number;
}

/** Um valor por pixel. Em tons de cinza vai de 0 a 255; em tinta, de 0 (papel) a 1. */
export interface Raster extends Size {
  data: Float32Array | Uint8Array;
}

/** Retângulo em pixels, com as bordas incluídas. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Quantidade de pixels com tinta. */
  area: number;
}

/** Leva um ponto do espaço da cartela, em casas, para a foto, em pixels. */
export type Projection = (x: number, y: number) => Point;

/** Logaritmo da probabilidade de cada dígito, de 0 a 9. */
export type DigitScores = readonly number[];
export type DigitClassifier = (ink: Raster, box: Box) => DigitScores;
