const { test, expect } = require('@playwright/test');

test('the start screen is usable while external font requests are stalled', async ({ browser }) => {
  const context = await browser.newContext();
  let fontRequests = 0;
  await context.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, () => {
    fontRequests += 1;
    // Keep these requests unresolved to model an unresponsive font service.
  });
  const page = await context.newPage();
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('#create-form button')).toBeVisible();
    await expect.poll(() => fontRequests).toBeGreaterThan(0);
    const navigation = page.waitForURL(/\/rooms\/\d{6}$/, { waitUntil: 'domcontentloaded' });
    await page.locator('#create-form button').click({ noWaitAfter: true });
    await navigation;
    await expect(page.locator('#waiting')).toBeVisible();
  } finally {
    await context.close();
  }
});
