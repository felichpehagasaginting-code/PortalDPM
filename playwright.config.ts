import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:3020',
    ...(process.env.CI ? {} : { channel: 'chrome' }),
  },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start -p 3020',
    url: 'http://127.0.0.1:3020',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
