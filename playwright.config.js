// E2E runs against the real server (real engine + real content) on port 3100.
// ORPHEUS_DEBUG=1 enables POST /api/rooms/:code/debug, which the ending tests
// use only to skip ahead to chapter 6; everything else goes through the UI.
const { defineConfig } = require('@playwright/test');
const port = process.env.ORPHEUS_E2E_PORT || '3100';
const baseURL = `http://127.0.0.1:${port}`;

module.exports = defineConfig({
  testDir: './test/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 10 * 60 * 1000,
  expect: { timeout: 15000 },
  reporter: [['list']],
  outputDir: process.env.ORPHEUS_E2E_OUTPUT_DIR || 'test-results/e2e',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 }
  },
  webServer: {
    command: 'node server.js',
    url: baseURL,
    env: { PORT: port, NODE_ENV: 'test', ORPHEUS_DEBUG: '1' },
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
