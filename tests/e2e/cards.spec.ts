import { expect, type Page, test } from '@playwright/test';
import { openCards, uploadPhotos } from '../support/app.ts';
import { photographCards, randomCard } from '../support/cardPhoto.ts';

async function reviewedNumbers(page: Page) {
  const values = await page
    .locator('input[name^="casa-"]')
    .evaluateAll((inputs: HTMLInputElement[]) => inputs.map((input) => Number(input.value)));
  return values.toSpliced(12, 0, 0).map((value) => value || null);
}

test('lê a cartela de uma foto inclinada e guarda depois de conferir', async ({ page, browser }) => {
  const card = randomCard(1);
  await openCards(page);
  await uploadPhotos(page, [await photographCards(browser, [card], { tilt: 12, rotation: -5, shadow: 0.35 })]);
  await expect(page.getByRole('heading', { name: 'Confira a cartela' })).toBeVisible();
  expect(await reviewedNumbers(page)).toEqual(card.numbers);
  await expect(page.getByLabel('Série ou nome de quem joga')).toHaveValue(card.series);

  await page.getByRole('button', { name: 'Salvar cartela' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Cartelas (1)' })).toBeVisible();
});

test('lê duas cartelas da mesma foto', async ({ page, browser }) => {
  const cards = [randomCard(2), randomCard(3)];
  await openCards(page);
  await uploadPhotos(page, [await photographCards(browser, cards)]);
  await expect(page.getByRole('heading', { name: 'Confira a cartela (mais 1 na fila)' })).toBeVisible();
  for (const card of cards) {
    expect(await reviewedNumbers(page)).toEqual(card.numbers);
    await page.getByRole('button', { name: 'Salvar cartela' }).click();
  }
  await expect(page.getByRole('article')).toHaveCount(2);
});

test('explica o que fazer quando a foto não tem cartela', async ({ page, browser }) => {
  await openCards(page);
  await uploadPhotos(page, [await photographCards(browser, [])]);
  await expect(page.getByRole('status')).toContainText('Não achei a cartela');
});

test('anuncia a quina no meio do sorteio e reiniciar apaga a cartela', async ({ page, browser }) => {
  const card = randomCard(4);
  await openCards(page);
  await uploadPhotos(page, [await photographCards(browser, [card])]);
  await page.getByRole('button', { name: 'Salvar cartela' }).click();
  await page.getByRole('button', { name: 'Sorteio' }).click();
  const bingo = page.getByRole('button', { name: `${card.series} fez uma quina!` });
  const draw = page.getByRole('button', { name: 'Sortear' });
  while (!(await bingo.isVisible())) await draw.click();
  await bingo.click();
  await expect(page.getByRole('article').getByText('Quina!')).toBeVisible();

  await page.getByRole('button', { name: 'Sorteio' }).click();
  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await page.getByRole('button', { name: 'Confirmar?' }).click();
  await page.reload();
  await expect(page.getByText('Inicie o sorteio')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cartelas', exact: true })).toBeVisible();
});
