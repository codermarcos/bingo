import { expect, test } from '@playwright/test';
import { openApp } from '../support/app.ts';

test('sorteia as 75 bolas sem repetir e para', async ({ page }) => {
  await openApp(page);
  const draw = page.getByRole('button', { name: 'Sortear' });
  for (let i = 0; i < 75; i++) await draw.click();
  await expect(page.getByText('Todos os 75 saíram')).toBeVisible();
  await expect(draw).toBeDisabled();
  await expect(page.getByRole('button', { name: /, sorteado$/ })).toHaveCount(75);
});

test('continua o jogo depois de recarregar a página', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Sortear' }).click();
  const ball = await page.getByRole('button', { name: /^Repetir/ }).textContent();
  await page.reload();
  await expect(page.getByRole('button', { name: `Repetir ${ball}` })).toBeVisible();
});

test('reiniciar pede confirmação', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Sortear' }).click();
  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await expect(page.getByText('1 sorteado, faltam 74')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar?' }).click();
  await expect(page.getByText('Inicie o sorteio')).toBeVisible();
});

test('mostra o painel inteiro sem rolar a tela', async ({ page }) => {
  await openApp(page);
  await expect(page.getByRole('button', { name: 'O 75, não sorteado' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Sortear' })).toBeInViewport({ ratio: 1 });
});
