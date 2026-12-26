/**
 * Roda no navegador: desenha números em fontes variadas, estraga a imagem como uma
 * foto faria e passa pelo mesmo preparo que o leitor usa no app.
 */
import { normalizeDigit } from '../../src/reader/classifier.ts';
import { findDigits } from '../../src/reader/digits.ts';
import { toInk } from '../../src/reader/ink.ts';
import type { Box } from '../../src/reader/types.ts';
import { seededRandom } from '../../tests/support/cards.ts';
import type { SampleBatch, SampleRequest } from './samples.ts';

const SIZE = { width: 88, height: 80 };

type Between = (min: number, max: number) => number;

function createContext(): CanvasRenderingContext2D {
  const context = Object.assign(document.createElement('canvas'), SIZE).getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas indisponível.');
  return context;
}

function drawPaper(context: CanvasRenderingContext2D, between: Between) {
  const { width, height } = SIZE;
  const paper = between(140, 255);
  context.resetTransform();
  context.filter = 'none';
  context.fillStyle = `rgb(${paper}, ${paper}, ${paper})`;
  context.fillRect(0, 0, width, height);
  const shadow = context.createLinearGradient(
    between(0, width),
    between(0, height),
    between(0, width),
    between(0, height),
  );
  shadow.addColorStop(0, `rgb(0 0 0 / ${Math.max(0, between(-0.3, 0.45))})`);
  shadow.addColorStop(1, 'transparent');
  context.fillStyle = shadow;
  context.fillRect(0, 0, width, height);
}

function drawNumber(context: CanvasRenderingContext2D, text: string, font: string, between: Between) {
  const ink = between(0, 75);
  const style = between(0, 1) < 0.3 ? 'italic' : 'normal';
  const weight = between(0, 1) < 0.4 ? 700 : 400;
  context.filter = `blur(${between(0, 2)}px)`;
  context.translate(SIZE.width / 2 + between(-6, 6), SIZE.height / 2 + between(-6, 6));
  context.transform(between(0.85, 1.15), between(-0.14, 0.14), between(-0.28, 0.28), between(0.85, 1.15), 0, 0);
  context.font = `${style} ${weight} ${between(36, 62)}px "${font}"`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = `rgb(${ink}, ${ink}, ${ink})`;
  context.strokeStyle = context.fillStyle;
  context.lineWidth = between(0.1, 1.6);
  context.fillText(text, 0, 2);
  if (between(0, 1) < 0.3) context.strokeText(text, 0, 2);
}

function photograph(context: CanvasRenderingContext2D, between: Between) {
  const { data } = context.getImageData(0, 0, SIZE.width, SIZE.height);
  const noise = between(0, 14);
  const gray = Float32Array.from({ length: SIZE.width * SIZE.height }, (_, i) =>
    Math.min(255, Math.max(0, data[i * 4] + (between(-1, 1) + between(-1, 1)) * 0.5 * noise)),
  );
  return toInk({ ...SIZE, data: gray });
}

const jitter = (box: Box, between: Between): Box => ({
  x0: box.x0 + Math.round(between(-1, 1)),
  y0: box.y0 + Math.round(between(-1, 1)),
  x1: box.x1 + Math.round(between(-1, 1)),
  y1: box.y1 + Math.round(between(-1, 1)),
  area: box.area,
});

async function loadFonts(fonts: SampleRequest['fonts']) {
  await Promise.all(
    fonts.map(async ({ name, url }) => {
      if (url) document.fonts.add(await new FontFace(name, `url(${url})`).load());
    }),
  );
}

globalThis.createSamples = async ({ count, seed, fonts }) => {
  await loadFonts(fonts);
  const random = seededRandom(seed);
  const between: Between = (min, max) => min + random() * (max - min);
  const context = createContext();
  const batch: SampleBatch = { images: [], labels: [] };
  while (batch.labels.length < count) {
    const text = String(Math.floor(between(1, 100)));
    drawPaper(context, between);
    drawNumber(context, text, fonts[Math.floor(random() * fonts.length)].name, between);
    const ink = photograph(context, between);
    const boxes = findDigits(ink);
    if (boxes.length !== text.length) continue; // Dígitos encostados: não dá para saber qual é qual.
    boxes.forEach((box, i) => {
      batch.labels.push(Number(text[i]));
      batch.images.push(Array.from(normalizeDigit(ink, jitter(box, between)), (value) => Math.round(value * 255)));
    });
  }
  return batch;
};
