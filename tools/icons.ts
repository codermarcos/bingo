/** Desenha os ícones do app instalado. Uso: npm run docs:icons */
import { chromium } from '@playwright/test';

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="display:block;width:100vw;height:100vh">
  <rect width="100" height="100" fill="#dc1c46"/>
  <circle cx="50" cy="50" r="33" fill="#fff"/>
  <text x="50" y="65" font-family="Inter, system-ui, sans-serif" font-size="42" font-weight="800" text-anchor="middle" fill="#1c1917">B</text>
</svg>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body { margin: 0 }</style>${ICON}`);
    await page.screenshot({ path: `public/icone-${size}.png` });
  }
} finally {
  await browser.close();
}
