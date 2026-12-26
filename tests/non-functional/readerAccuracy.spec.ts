import { expect, test } from '@playwright/test';
import { openCards, uploadPhotos } from '../support/app.ts';
import { photographCards, randomCard } from '../support/cardPhoto.ts';
import { seededRandom } from '../support/cards.ts';
import { BUDGETS } from './budgets.ts';

const SAMPLES = 40;
const FONTS = ['serif', 'sans-serif', 'Georgia, serif', 'Arial, sans-serif'];

test('acerta as cartelas em condições variadas e avisa quando tem dúvida', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const random = seededRandom(2026);
  const between = (min: number, max: number) => min + random() * (max - min);
  const result = { cells: 0, correct: 0, silentErrors: 0, series: 0 };

  await openCards(page);
  for (let i = 0; i < SAMPLES; i++) {
    const card = randomCard(1000 + i);
    const photo = await photographCards(browser, [card], {
      font: FONTS[i % FONTS.length],
      tilt: between(-22, 22),
      rotation: between(-10, 10),
      blur: between(0, 1.6),
      shadow: between(0, 0.45),
    });
    await uploadPhotos(page, [photo]);
    await expect(page.getByLabel('B, linha 1')).toBeVisible();
    const read = await page
      .locator('input[name^="casa-"]')
      .evaluateAll((inputs: HTMLInputElement[]) =>
        inputs.map((input) => ({ value: Number(input.value), flagged: input.ariaInvalid === 'true' })),
      );
    const expected = card.numbers.filter((number) => number !== null);
    result.cells += expected.length;
    result.correct += read.filter(({ value }, cell) => value === expected[cell]).length;
    result.silentErrors += read.filter(({ value, flagged }, cell) => value !== expected[cell] && !flagged).length;
    result.series += (await page.getByLabel('Série ou nome de quem joga').inputValue()) === card.series ? 1 : 0;
    await page.getByRole('button', { name: 'Descartar' }).click();
  }

  test.info().annotations.push({ type: 'precisão', description: JSON.stringify(result) });
  expect(result.silentErrors).toBe(BUDGETS.reader.silentErrors);
  expect(result.correct / result.cells).toBeGreaterThanOrEqual(BUDGETS.reader.cellAccuracy);
  expect(result.series / SAMPLES).toBeGreaterThanOrEqual(BUDGETS.reader.seriesAccuracy);
});
