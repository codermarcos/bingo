import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.CHROMIUM_PATH;

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    // O app promete funcionar sem internet, então todo teste roda com a rede desligada.
    offline: true,
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'e2e', testDir: 'tests/e2e' },
    // Medidas de tempo ficam erradas se outros testes disputarem a CPU.
    { name: 'nao-funcional', testDir: 'tests/non-functional', workers: 1, fullyParallel: false },
  ],
});
