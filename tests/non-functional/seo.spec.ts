import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { BUILD_PATH, openApp, openCards } from '../support/app.ts';

const SITE = 'https://bingo.codermarcos.link/';
const publicFile = (name: string) => readFileSync(new URL(`../../dist/${name}`, import.meta.url));

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('o buscador encontra título, descrição e texto', async ({ page }) => {
    await openApp(page);
    expect((await page.title()).length).toBeLessThanOrEqual(60);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.length).toBeLessThanOrEqual(160);
    await expect(page.getByRole('heading', { level: 2 })).toContainText('Sorteador de bingo');
  });
});

test('o texto vem antes do código embutido', () => {
  const html = readFileSync(BUILD_PATH, 'utf8');
  expect(html.indexOf('</section>')).toBeGreaterThan(0);
  expect(html.indexOf('</section>')).toBeLessThan(50_000);
  expect(html.indexOf('<script type="module"')).toBeGreaterThan(html.indexOf('</section>'));
});

test('todos os endereços apontam para o mesmo site', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', SITE);
  const data = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(data ?? '')).toMatchObject({ '@type': 'WebApplication', url: SITE });
  expect(publicFile('robots.txt').toString()).toContain(`Sitemap: ${SITE}sitemap.xml`);
  expect(publicFile('sitemap.xml').toString()).toContain(`<loc>${SITE}</loc>`);
});

test('a imagem de compartilhamento existe no tamanho anunciado', async ({ page }) => {
  await openApp(page);
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  const png = publicFile(image?.replace(SITE, '') ?? '');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('o texto fica abaixo do jogo, sem cobrir as cartelas', async ({ page }) => {
  await openCards(page);
  await page.getByRole('button', { name: 'Digitar' }).click();
  const game = await page.getByRole('main').boundingBox();
  const save = await page.getByRole('button', { name: 'Salvar cartela' }).boundingBox();
  const about = await page.locator('.about').boundingBox();
  if (!game || !save || !about) throw new Error('Falta uma parte da página.');
  expect(about.y).toBeGreaterThanOrEqual(game.y + game.height);
  expect(about.y).toBeGreaterThanOrEqual(save.y + save.height);
});
