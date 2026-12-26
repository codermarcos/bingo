import type { CardNumbers } from '../domain/card.ts';
import { dataUrlToBytes } from '../shared/dataUrl.ts';
import { createDigitClassifier } from './classifier.ts';
import { rectify } from './geometry.ts';
import { splitWeights } from './network.ts';
import { readCards } from './readCards.ts';
import type { DigitClassifier, Projection, Raster } from './types.ts';
import weightsUrl from './weights.bin?inline';

export interface PhotoReading {
  numbers: CardNumbers;
  uncertain: boolean[];
  series: string;
  /** Cartela alinhada, como imagem, para comparar com a leitura. */
  preview: string;
}

const MAX_SIDE = 1800;
const PREVIEW = { width: 400, height: 400 };
const PREVIEW_REGION = { x0: -0.1, y0: -0.1, x1: 5.1, y1: 5.1 };
const COLOR_START = 25;
const COLOR_GAIN = 1.2;

let classifier: DigitClassifier | undefined;
const getClassifier = () =>
  (classifier ??= createDigitClassifier(splitWeights(new Float32Array(dataUrlToBytes(weightsUrl).buffer))));

function createCanvas(width: number, height: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Este navegador não consegue ler imagens.');
  return { canvas, context };
}

/** Usa o canal mais claro e clareia as cores vivas: marca-texto e lápis de cor somem. */
export function toGray({ data, width, height }: Pick<ImageData, 'data' | 'width' | 'height'>): Raster {
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const [red, green, blue] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const light = Math.max(red, green, blue);
    const color = light - Math.min(red, green, blue);
    gray[i] = Math.min(255, light + Math.max(0, color - COLOR_START) * COLOR_GAIN);
  }
  return { data: gray, width, height };
}

function drawPreview(image: Raster, project: Projection): string {
  const { canvas, context } = createCanvas(PREVIEW.width, PREVIEW.height);
  const pixels = context.createImageData(PREVIEW.width, PREVIEW.height);
  rectify(image, project, PREVIEW_REGION, PREVIEW).data.forEach((value, i) => {
    pixels.data.set([value, value, value, 255], i * 4);
  });
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.7);
}

/** Lê as cartelas de uma foto. Tudo acontece no aparelho, sem enviar a imagem. */
export function readPhoto(photo: HTMLImageElement): PhotoReading[] {
  const scale = Math.min(1, MAX_SIDE / Math.max(photo.naturalWidth, photo.naturalHeight));
  const { canvas, context } = createCanvas(
    Math.round(photo.naturalWidth * scale),
    Math.round(photo.naturalHeight * scale),
  );
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const image = toGray(context.getImageData(0, 0, canvas.width, canvas.height));
  return readCards(image, getClassifier()).map(({ numbers, uncertain, series, project }) => ({
    numbers,
    uncertain,
    series,
    preview: drawPreview(image, project),
  }));
}
