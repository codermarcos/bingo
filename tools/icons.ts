/** Desenha os ícones e a imagem de compartilhamento. Uso: npm run docs:icons */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="display:block;width:100vw;height:100vh">
  <rect width="100" height="100" fill="#dc1c46"/>
  <circle cx="50" cy="50" r="33" fill="#fff"/>
  <text x="50" y="65" font-family="Inter, system-ui, sans-serif" font-size="42" font-weight="800" text-anchor="middle" fill="#1c1917">B</text>
</svg>`;

const SHARE = `<style>
  body { display: grid; align-content: center; height: 100vh; margin: 0; background: #1c1917; color: #fff; text-align: center }
  h1 { margin: 0; font: 800 88px system-ui, sans-serif }
  svg { display: block; width: 100% }
</style><h1>Sorteador de bingo</h1>${readFileSync('docs/imagens/capa.svg', 'utf8')}`;

/** O formato ICO aceita um PNG dentro: basta o cabeçalho de 22 bytes na frente. */
function toIco(png: Buffer, size: number) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(header.length, 18);
  return Buffer.concat([header, png]);
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body { margin: 0 }</style>${ICON}`);
    await page.screenshot({ path: `public/icone-${size}.png` });
  }
  const favicon = await browser.newPage({ viewport: { width: 48, height: 48 } });
  await favicon.setContent(`<style>body { margin: 0 }</style>${ICON}`);
  writeFileSync('public/favicon.ico', toIco(await favicon.screenshot(), 48));

  const share = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await share.setContent(SHARE);
  await share.screenshot({ path: 'public/compartilhar.png' });
} finally {
  await browser.close();
}
