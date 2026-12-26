import { expect, test } from '@playwright/test';
import { openCards, uploadPhotos } from '../support/app.ts';
import { photographCards, randomCard } from '../support/cardPhoto.ts';

test('nenhum pedido sai do aparelho, nem com a internet ligada', async ({ page, context, browser }) => {
  await context.setOffline(false);
  const requests: string[] = [];
  page.on('request', (request) => {
    if (!/^(?:file|data|blob):/.test(request.url())) requests.push(request.url());
  });
  await openCards(page);
  await uploadPhotos(page, [await photographCards(browser, [randomCard(5)])]);
  await page.getByRole('button', { name: 'Salvar cartela' }).click();
  await page.getByRole('button', { name: 'Sorteio' }).click();
  await page.getByRole('button', { name: 'Sortear' }).click();
  expect(requests).toEqual([]);
});
