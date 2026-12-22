import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    screenshot: 'only-on-failure',
    // O Chrome completo: a edição reduzida que o Playwright usa por padrão não tem notificações.
    ...(process.env.CH ? { launchOptions: { executablePath: process.env.CH } } : { channel: 'chromium' }),
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
