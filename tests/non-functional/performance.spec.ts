import { type CDPSession, expect, type Page, test } from '@playwright/test';
import { openApp, openCards, uploadPhotos } from '../support/app.ts';
import { photographCards, randomCard } from '../support/cardPhoto.ts';
import { BUDGETS } from './budgets.ts';

const CPU_SLOWDOWN = 4;

async function slowDown(page: Page): Promise<CDPSession> {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  return session;
}

test('abre rápido e sem a tela pular', async ({ page }) => {
  await page.addInitScript(() => {
    const shifts = { total: 0 };
    Object.assign(globalThis, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) shifts.total += (entry as PerformanceEntry & { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await slowDown(page);
  await openApp(page);
  await expect(page.getByRole('button', { name: 'Sortear' })).toBeEnabled();
  const load = await page.evaluate(() => ({
    firstPaintMs: performance.getEntriesByName('first-contentful-paint')[0].startTime,
    readyMs: performance.now(),
    layoutShift: (globalThis as unknown as { shifts: { total: number } }).shifts.total,
  }));
  test.info().annotations.push({ type: 'carga', description: JSON.stringify(load) });
  expect(load.firstPaintMs).toBeLessThan(BUDGETS.load.firstPaintMs);
  expect(load.readyMs).toBeLessThan(BUDGETS.load.readyMs);
  expect(load.layoutShift).toBeLessThan(BUDGETS.load.layoutShift);
});

test('responde logo ao sortear e não acumula memória', async ({ page }) => {
  await openApp(page);
  const session = await slowDown(page);
  const slowest = await page.evaluate(async () => {
    const button = [...document.querySelectorAll('button')].find(({ textContent }) => textContent === 'Sortear');
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    let worst = 0;
    for (let i = 0; i < 75; i++) {
      const start = performance.now();
      button?.click();
      await nextFrame();
      worst = Math.max(worst, performance.now() - start);
    }
    return worst;
  });
  await session.send('HeapProfiler.collectGarbage');
  const { usedSize } = await session.send('Runtime.getHeapUsage');
  const heapMb = usedSize / 1024 ** 2;
  test.info().annotations.push({ type: 'uso', description: JSON.stringify({ drawMs: slowest, heapMb }) });
  expect(slowest).toBeLessThan(BUDGETS.runtime.drawMs);
  expect(heapMb).toBeLessThan(BUDGETS.runtime.heapMb);
});

test('lê a foto em tempo aceitável', async ({ page, browser }) => {
  const photo = await photographCards(browser, [randomCard(9)]);
  await openCards(page);
  await slowDown(page);
  const start = Date.now();
  await uploadPhotos(page, [photo]);
  await expect(page.getByRole('heading', { name: 'Confira a cartela' })).toBeVisible({ timeout: 30_000 });
  const readPhotoMs = Date.now() - start;
  test.info().annotations.push({ type: 'leitura', description: JSON.stringify({ readPhotoMs }) });
  expect(readPhotoMs).toBeLessThan(BUDGETS.runtime.readPhotoMs);
});
