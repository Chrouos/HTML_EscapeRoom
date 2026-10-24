// E2E runs against the real server (real engine + real content) on port 3100.
// ORPHEUS_DEBUG=1 enables POST /api/rooms/:code/debug, which the ending tests
// use only to skip ahead to chapter 6; everything else goes through the UI.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './test/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 10 * 60 * 1000,
  expect: { timeout: 15000 },
  reporter: [['list']],
  outputDir: 'test-results/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 }
  },
  webServer: {
    command: 'node server.js',
    url: 'http://127.0.0.1:3100',
    env: { PORT: '3100', NODE_ENV: 'test', ORPHEUS_DEBUG: '1' },
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
