import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { INPUT_SIZE } from '../../src/reader/network.ts';

export interface SampleRequest {
  count: number;
  seed: number;
  /** Sem `url`, usa uma fonte já instalada no sistema. */
  fonts: { name: string; url?: string }[];
}

export interface SampleBatch {
  /** Uma imagem de 24x24 por dígito, com valores de 0 a 255. */
  images: number[][];
  labels: number[];
}

declare global {
  /** Publicada por sampler.ts dentro do navegador. */
  var createSamples: (request: SampleRequest) => Promise<SampleBatch>;
}

export interface Samples {
  images: Uint8Array;
  labels: Uint8Array;
}

export type SampleSet = 'train' | 'test';

const FOLDER = new URL('data/', import.meta.url);
const PIXELS = INPUT_SIZE ** 2;

export function saveSamples(name: SampleSet, batches: readonly SampleBatch[]) {
  mkdirSync(FOLDER, { recursive: true });
  const images = batches.flatMap((batch) => batch.images.map((image) => Uint8Array.from(image)));
  writeFileSync(new URL(`${name}.images`, FOLDER), Buffer.concat(images));
  writeFileSync(new URL(`${name}.labels`, FOLDER), Uint8Array.from(batches.flatMap(({ labels }) => labels)));
}

export const loadSamples = (name: SampleSet): Samples => ({
  images: readFileSync(new URL(`${name}.images`, FOLDER)),
  labels: readFileSync(new URL(`${name}.labels`, FOLDER)),
});

/** Copia uma amostra para a entrada da rede e devolve o dígito certo. */
export function readSample({ images, labels }: Samples, index: number, input: Float32Array): number {
  for (let i = 0; i < PIXELS; i++) input[i] = images[index * PIXELS + i] / 255;
  return labels[index];
}
