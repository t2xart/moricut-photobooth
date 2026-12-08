import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:3100',
    ...(process.env.PW_CHANNEL || !process.env.CI
      ? { channel: process.env.PW_CHANNEL ?? 'msedge' }
      : {}),
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'node --no-warnings dist-server/server/index.js',
    url: 'http://127.0.0.1:3100/api/health',
    reuseExistingServer: false,
    env: {
      PORT: '3100',
      MORICUT_DATA_DIR: '.test-e2e-data',
    },
  },
});
