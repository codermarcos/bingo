import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

/**
 * O código embutido passa de 1 MB. No fim da página, ele deixa o texto no começo do
 * arquivo, onde alcançam os buscadores que só leem a primeira parte.
 */
const codeLast = {
  name: 'codigo-no-fim',
  enforce: 'post' as const,
  generateBundle(_options: unknown, bundle: Record<string, { type: string; source?: string | Uint8Array }>) {
    const page = bundle['index.html'];
    if (typeof page.source !== 'string') throw new Error('O build não gerou o index.html.');
    let code = '';
    const rest = page.source.replace(/<script type="module"[^>]*>[\s\S]*?<\/script>/, (script) => {
      code = script;
      return '';
    });
    page.source = rest.replace('</body>', () => `${code}</body>`);
  },
};

export default defineConfig({
  // O build vira um único HTML, que abre direto do disco e sem internet.
  plugins: [react(), viteSingleFile(), codeLast],
  assetsInclude: ['**/*.bin'],
  build: { target: 'es2023' },
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: 'tests/unit/setup.ts',
    restoreMocks: true,
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/vite-env.d.ts'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: { statements: 90, branches: 85, functions: 90, lines: 90 },
    },
  },
});
