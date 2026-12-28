import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { BUILD_PATH } from '../support/app.ts';
import { BUDGETS } from './budgets.ts';

const EMBEDDED_BINARY = /data:(?:audio\/mpeg|application\/octet-stream);base64,[\w+/=]+/g;
const html = readFileSync(BUILD_PATH, 'utf8');
const kilobytes = (content: string | Buffer) => Buffer.byteLength(content) / 1024;

test('o arquivo único cabe no limite', () => {
  const sizes = {
    totalKb: kilobytes(html),
    gzipKb: kilobytes(gzipSync(html)),
    codeGzipKb: kilobytes(gzipSync(html.replace(EMBEDDED_BINARY, ''))),
  };
  test.info().annotations.push({ type: 'tamanho', description: JSON.stringify(sizes) });
  expect(html.match(EMBEDDED_BINARY)).toHaveLength(76);
  expect(sizes.totalKb).toBeLessThan(BUDGETS.bundle.totalKb);
  expect(sizes.gzipKb).toBeLessThan(BUDGETS.bundle.gzipKb);
  expect(sizes.codeGzipKb).toBeLessThan(BUDGETS.bundle.codeGzipKb);
});

test('o HTML não aponta para nenhum arquivo externo', () => {
  const tags = html
    .replaceAll(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, (block) => block.slice(0, block.indexOf('>') + 1))
    // Link para clicar e endereço oficial não carregam nada.
    .replaceAll(/<a [^>]*>|<link rel="canonical"[^>]*>/g, '');
  expect(tags).not.toMatch(/(?:src|href)="(?!data:)/);
});
