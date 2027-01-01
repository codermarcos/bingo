/** Refaz as imagens da documentação a partir do build. Uso: npm run docs:screenshots */
import { mkdirSync, writeFileSync } from 'node:fs';
import { type Browser, chromium, devices } from '@playwright/test';
import { openApp, uploadPhotos } from '../tests/support/app.ts';
import { photographCards, randomCard } from '../tests/support/cardPhoto.ts';

const FOLDER = 'docs/imagens';
const image = (name: string) => ({ path: `${FOLDER}/${name}.png` });
const drawnBalls = (count: number) =>
  randomCard(4)
    .numbers.filter((number) => number !== null)
    .slice(0, count);

async function openPhone(browser: Browser, colorScheme: 'light' | 'dark') {
  const context = await browser.newContext({ ...devices['Pixel 7'], colorScheme, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await openApp(page);
  return page;
}

mkdirSync(FOLDER, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const photo = await photographCards(browser, [randomCard(4)], {
    tilt: 14,
    rotation: -6,
    shadow: 0.35,
    font: 'serif',
  });
  writeFileSync(`${FOLDER}/foto.png`, photo);

  const page = await openPhone(browser, 'light');
  await page.getByRole('button', { name: 'Cartelas' }).click();
  await uploadPhotos(page, [photo]);
  await page.getByRole('heading', { name: 'Confira a cartela' }).waitFor();
  await page.screenshot(image('conferir'));
  await page.locator('form img').screenshot(image('alinhada'));
  await page.getByRole('button', { name: 'Salvar cartela' }).click();

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(
      (drawn) => {
        localStorage.setItem('sorteador-de-bingo:sorteio', JSON.stringify(drawn));
      },
      [22, 47, 3, 68, ...drawnBalls(5)],
    );
    await page.reload();
    await page.screenshot(image(`sorteio-${colorScheme}`));
  }
  await page.getByRole('button', { name: /fez uma quina!$/ }).click();
  await page.screenshot(image('cartelas'));
} finally {
  await browser.close();
}
