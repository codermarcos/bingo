import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openApp, openCards } from '../support/app.ts';

const violations = async (page: Page) => {
  const { violations: found } = await new AxeBuilder({ page }).analyze();
  return found.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => String(target)).join(', ')}`);
};

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`tema ${colorScheme}`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });

    test('o sorteio é acessível', async ({ page }) => {
      await openApp(page);
      for (let i = 0; i < 20; i++) await page.getByRole('button', { name: 'Sortear' }).click();
      expect(await violations(page)).toEqual([]);
    });

    test('a conferência da cartela é acessível', async ({ page }) => {
      await openCards(page);
      expect(await violations(page)).toEqual([]);
      await page.getByRole('button', { name: 'Digitar' }).click();
      await page.getByRole('button', { name: 'Salvar cartela' }).click();
      expect(await violations(page)).toEqual([]);
    });
  });
}
