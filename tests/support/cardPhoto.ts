import type { Browser } from '@playwright/test';
import { ballsOfColumn, LETTERS } from '../../src/domain/bingo.ts';
import { CARD_SIZE, type CardNumbers, FREE_CELL } from '../../src/domain/card.ts';
import { seededRandom } from './cards.ts';

export interface PrintedCard {
  numbers: CardNumbers;
  series: string;
}

export interface PhotoOptions {
  font?: string;
  tilt?: number;
  rotation?: number;
  blur?: number;
  shadow?: number;
}

export function randomCard(seed: number): PrintedCard {
  const random = seededRandom(seed);
  const columns = LETTERS.map((_, column) =>
    ballsOfColumn(column)
      .map((ball) => ({ ball, order: random() }))
      .toSorted((a, b) => a.order - b.order)
      .map(({ ball }) => ball),
  );
  const numbers = Array.from({ length: CARD_SIZE ** 2 }, (_, cell) =>
    cell === FREE_CELL ? null : columns[cell % CARD_SIZE][Math.floor(cell / CARD_SIZE)],
  );
  return { numbers, series: String(100 + Math.floor(random() * 900)) };
}

function cardHtml({ numbers, series }: PrintedCard): string {
  const cells = numbers.map((number) => `<td>${number ?? '<small>LIVRE</small>'}</td>`);
  const rows = Array.from({ length: CARD_SIZE }, (_, row) => cells.slice(row * CARD_SIZE, (row + 1) * CARD_SIZE));
  return `<div class="card">
    <table>
      <tr>${LETTERS.map((letter) => `<th>${letter}</th>`).join('')}</tr>
      ${rows.map((row) => `<tr>${row.join('')}</tr>`).join('')}
    </table>
    <p>${series}</p>
  </div>`;
}

function photoCss({ font = 'serif', tilt = 0, rotation = 0, blur = 0, shadow = 0 }: PhotoOptions): string {
  return `
    body { margin: 0; height: 100vh; display: grid; place-items: center; background: #6b5a48; overflow: hidden; }
    .cards { display: flex; gap: 60px; filter: blur(${blur}px); transform: perspective(1600px) rotateX(${tilt}deg) rotateZ(${rotation}deg); }
    .card { padding: 40px; background: #eceae4; color: #1d1b1a; font-family: ${font}; }
    table { border-spacing: 8px; }
    td { width: 104px; height: 94px; border: 3px solid #2a2726; border-radius: 9px; text-align: center; font-size: 58px; }
    th { font-size: 60px; }
    small { font-size: 22px; }
    p { margin: 10px 44px; font: italic 700 36px ${font}; }
    .shadow { position: fixed; inset: 0; background: linear-gradient(115deg, rgb(0 0 0 / ${shadow}) 38%, transparent 46%); }`;
}

/** Fotografa cartelas de mentira, com inclinação, sombra e desfoque à escolha. */
export async function photographCards(browser: Browser, cards: readonly PrintedCard[], options: PhotoOptions = {}) {
  const page = await browser.newPage({ viewport: { width: 320 + 740 * cards.length, height: 1100 } });
  try {
    await page.setContent(
      `<style>${photoCss(options)}</style><div class="cards">${cards.map(cardHtml).join('')}</div><div class="shadow"></div>`,
    );
    return await page.screenshot();
  } finally {
    await page.close();
  }
}
