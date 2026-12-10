import { defineConfig, devices } from "@playwright/test";

/* Testes de interface: sobem a API com Postgres em memória, o app e o admin, e usam o modo local
   (sem Supabase). No CI rodam a cada PR; localmente, `pnpm e2e` reaproveita servidores já abertos. */
const CI = !!process.env.CI;
export default defineConfig({
  testDir: ".",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: CI ? 1 : 0,
  reporter: CI ? [["github"], ["html", { open: "never", outputFolder: "../playwright-report" }]] : "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure", ...devices["Pixel 7"] },
  webServer: [
    { command: "pnpm --filter @desenvolva/api start:local", url: "http://localhost:8787/health", env: { PGLITE_DIR: "memory://" }, reuseExistingServer: !CI, timeout: 120_000, cwd: ".." },
    { command: "pnpm --filter @desenvolva/web dev", url: "http://localhost:3000", reuseExistingServer: !CI, timeout: 120_000, cwd: ".." },
    { command: "pnpm --filter @desenvolva/admin dev", url: "http://localhost:3001", reuseExistingServer: !CI, timeout: 120_000, cwd: ".." }
  ]
});
