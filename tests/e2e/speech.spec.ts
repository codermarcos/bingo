import { expect, type Page, test } from '@playwright/test';
import { openApp } from '../support/app.ts';

/** Registra o volume de tudo que o Web Audio e o elemento de áudio tocam de verdade. */
async function recordPlayback(page: Page) {
  await page.addInitScript(() => {
    const played: string[] = [];
    Object.assign(globalThis, { played });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function record(...args) {
      const peak = this.buffer?.getChannelData(0).reduce((max, value) => Math.max(max, Math.abs(value)), 0) ?? 0;
      played.push(peak > 0.5 ? 'web-audio' : 'mudo');
      start.apply(this, args);
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function record() {
      await play.apply(this);
      played.push('elemento');
    };
  });
  return () => page.evaluate(() => (globalThis as unknown as { played: string[] }).played);
}

test('lê a bola ao sortear e ao tocar em qualquer número', async ({ page }) => {
  const played = await recordPlayback(page);
  await openApp(page);
  await page.getByRole('button', { name: 'Sortear' }).click();
  await expect.poll(played).toEqual(['web-audio']);
  await page.getByRole('button', { name: /^G 58/ }).click();
  await expect.poll(played).toEqual(['web-audio', 'web-audio']);
});

test('usa o elemento de áudio quando o Web Audio fica travado', async ({ page }) => {
  const played = await recordPlayback(page);
  await page.addInitScript(() => {
    AudioContext.prototype.resume = () => Promise.withResolvers<void>().promise;
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' });
  });
  await openApp(page);
  await page.getByRole('button', { name: 'Sortear' }).click();
  await expect.poll(played).toEqual(['elemento']);
});

test('não toca nada com o som desligado e avisa na tela', async ({ page }) => {
  const played = await recordPlayback(page);
  await openApp(page);
  await page.getByRole('button', { name: 'Com som' }).click();
  await page.getByRole('button', { name: 'Sortear' }).click();
  await expect(page.getByRole('status')).toContainText('som está desligado');
  expect(await played()).toEqual([]);
});
