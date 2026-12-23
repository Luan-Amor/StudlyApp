import { defineConfig } from '@playwright/test';

// E2E do cadastro (história 1.2): cada teste sobe o servidor de verdade com banco temporário
// (e2e/servidor.ts). Usa o Google Chrome do sistema; nenhum navegador é baixado.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: {
    channel: 'chrome',
    headless: true,
    locale: 'pt-BR',
    trace: 'retain-on-failure',
  },
});
