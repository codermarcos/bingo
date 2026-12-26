/** Gera as amostras de treino e de teste. Uso: npm run train:samples -- [quantidade] */
import { readdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { saveSamples, type SampleBatch, type SampleRequest, type SampleSet } from './samples.ts';

const BATCH = 4000;
/** Ficam fora do treino, para medir o acerto em fontes que a rede nunca viu. */
const HELD_OUT = new Set(['cardo', 'tinos', 'lato', 'bitter', 'gelasio']);
/** As cartelas brasileiras mais comuns usam Palatino, por isso ela pesa mais. */
const SYSTEM_FONTS = ['TeX Gyre Pagella', 'TeX Gyre Pagella', 'TeX Gyre Pagella', 'DejaVu Sans', 'DejaVu Serif'];

const fontsFolder = new URL('fonts/node_modules/@fontsource/', import.meta.url);
const webFonts = readdirSync(fontsFolder).map((name) => {
  const file = new URL(`${name}/files/${name}-latin-400-normal.woff2`, fontsFolder);
  return { name, url: `data:font/woff2;base64,${readFileSync(file, 'base64')}` };
});

const total = Number(process.argv[2] ?? 56_000);
const sets: { name: SampleSet; count: number; seed: number; fonts: SampleRequest['fonts'] }[] = [
  {
    name: 'train',
    count: total,
    seed: 1,
    fonts: [...webFonts.filter(({ name }) => !HELD_OUT.has(name)), ...SYSTEM_FONTS.map((name) => ({ name }))],
  },
  {
    name: 'test',
    count: Math.ceil(total / 18),
    seed: 100_000,
    fonts: webFonts.filter(({ name }) => HELD_OUT.has(name)),
  },
];

const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  await page.goto(new URL('tools/training/sampler.html', server.resolvedUrls?.local[0]).href);
  await page.waitForFunction(() => 'createSamples' in globalThis);
  for (const { name, count, seed, fonts } of sets) {
    const batches: SampleBatch[] = [];
    for (let made = 0; made < count; made += BATCH) {
      const request: SampleRequest = { count: Math.min(BATCH, count - made), seed: seed + made, fonts };
      batches.push(await page.evaluate((options) => createSamples(options), request));
      console.log(`${name}: ${Math.min(made + BATCH, count)} de ${count}`);
    }
    saveSamples(name, batches);
  }
} finally {
  await browser.close();
  await server.close();
}
