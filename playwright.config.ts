import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:3100',
    // Permite usar um Chromium já instalado (ex.: PW_CHROMIUM_PATH=/opt/pw-browsers/chromium).
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    {
      name: 'computador',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: [
    {
      command: 'node e2e/serve.mjs',
      url: 'http://localhost:3100/hoje/',
      reuseExistingServer: !process.env.CI,
    },
    {
      // API local com banco em memória e login de teste.
      command: 'pnpm --filter @desenvolva/api start:local',
      url: 'http://localhost:8787/health',
      env: { PGLITE_DIR: 'memory', WEB_ORIGIN: 'http://localhost:3100', PORT: '8787' },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
