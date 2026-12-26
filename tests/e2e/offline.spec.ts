import { test as base, expect } from '@playwright/test';
import { serveBuild } from '../support/server.ts';

type Site = Awaited<ReturnType<typeof serveBuild>>;

const test = base.extend<{ site: Site }>({
  /** Site já aberto uma vez, com internet, e guardado no aparelho. */
  site: async ({ page, context }, provide) => {
    await context.setOffline(false);
    const site = await serveBuild();
    await page.goto(site.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await provide(site);
    site.stop();
  },
});

test('o site publicado abre e guarda o jogo depois que a internet cai', async ({ page, site }) => {
  await page.getByRole('button', { name: 'Sortear' }).click();
  site.stop();
  await page.reload();
  await expect(page.getByText('1 sorteado, faltam 74')).toBeVisible();
  await page.getByRole('button', { name: 'Sortear' }).click();
  await expect(page.getByText('2 sorteados, faltam 73')).toBeVisible();
});

test('o navegador aceita instalar o site na tela inicial', async ({ page, context, site }) => {
  const session = await context.newCDPSession(page);
  const { errors, data } = await session.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  expect(JSON.parse(data ?? '{}')).toMatchObject({ short_name: 'Bingo', display: 'standalone' });
  for (const icon of ['icone-192.png', 'icone-512.png']) {
    expect((await page.request.get(site.url + icon)).status()).toBe(200);
  }
});
