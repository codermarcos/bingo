import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

export const BUILD_PATH = fileURLToPath(new URL('../../dist/index.html', import.meta.url));

/** Abre o arquivo do build direto do disco, como faz quem baixa o app. */
export async function openApp(page: Page) {
  await page.goto(`file://${BUILD_PATH}`);
}

export async function openCards(page: Page) {
  await openApp(page);
  await page.getByRole('button', { name: 'Cartelas' }).click();
}

export async function uploadPhotos(page: Page, photos: readonly Buffer[]) {
  const files = photos.map((buffer, i) => ({ name: `cartela-${i}.png`, mimeType: 'image/png', buffer }));
  await page.getByTestId('galeria').setInputFiles(files);
}
