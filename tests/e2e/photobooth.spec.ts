import { test, expect } from '@playwright/test';

test.describe('MoriCut Multi-Theme & Dual-City Photobooth E2E', () => {
  test('renders landing showcase cleanly and navigates to studio', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.locator('h1')).toContainText('MoriCut dual-city photobooth');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.locator('a.btn--primary', { hasText: 'Start a session' }).first().click();
    await expect(page).toHaveURL(/\/booth/);
    await expect(page.locator('h1')).toContainText('4 POSES');
    expect(errors).toEqual([]);
  });

  test('executes complete viral LDR flow: Partner A capture -> ?b=code link -> Partner B mirror -> Dispenser Print -> PNG download', async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    const errorsA: string[] = [];
    pageA.on('pageerror', (err) => errorsA.push(err.message));

    await pageA.goto('/booth');
    await pageA.getByTestId('camera-demo-btn').click();
    // Cycle countdown from 3s -> 5s -> 1s for fast deterministic capture
    await pageA.getByTestId('countdown-toggle-btn').click();
    await pageA.getByTestId('countdown-toggle-btn').click();
    await expect(pageA.getByTestId('countdown-toggle-btn')).toHaveText('1s');

    await pageA.getByTestId('start-capture-btn').click();

    await expect(pageA.locator('h1')).toContainText('YOUR HALF IS READY', { timeout: 20_000 });
    for (let i = 0; i < 4; i += 1) {
      await expect(pageA.getByTestId(`strip-slot-A-${i}`).locator('img')).toBeVisible();
    }

    const shareHref = await pageA.getByTestId('partner-share-anchor').getAttribute('href');
    expect(shareHref).toMatch(/^\/\?b=[A-Za-z0-9_-]+$/);
    await contextA.close();

    // Partner B opens share link from City B in an isolated browser context
    const contextB = await browser.newContext({ acceptDownloads: true });
    const pageB = await contextB.newPage();
    const errorsB: string[] = [];
    pageB.on('pageerror', (err) => errorsB.push(err.message));

    await pageB.goto(shareHref!);
    await expect(pageB.locator('h1')).toContainText('YOUR HALF IS WAITING', { timeout: 10_000 });
    for (let i = 0; i < 4; i += 1) {
      await expect(pageB.getByTestId(`strip-slot-A-${i}`).locator('img')).toBeVisible();
    }

    await pageB.getByTestId('camera-demo-btn').click();
    await pageB.getByTestId('countdown-toggle-btn').click();
    await pageB.getByTestId('countdown-toggle-btn').click();
    await pageB.getByTestId('start-partner-b-btn').click();

    // Deco Editor appears after Partner B finishes 4 poses
    await expect(pageB.getByTestId('print-strip-btn')).toBeVisible({ timeout: 20_000 });
    await pageB.getByTestId('print-strip-btn').click();

    // Dispenser transitions to Final Strip Review modal
    await expect(pageB.getByTestId('final-strip-img')).toBeVisible({ timeout: 10_000 });

    const downloadPromise = pageB.waitForEvent('download');
    await pageB.getByTestId('save-strip-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^moricut-other-half-.*\.png$/);

    await pageB.getByTestId('close-strip-modal-btn').click();
    await expect(pageB.getByTestId('final-strip-img')).toBeHidden();

    expect(errorsA).toEqual([]);
    expect(errorsB).toEqual([]);
    await contextB.close();
  });

  test('renders 384px thermal receipt theme and exports dithered PNG strip', async ({ page }) => {
    await page.goto('/booth?theme=thermal-zine&mode=solo');
    await page.getByTestId('camera-demo-btn').click();
    await page.getByTestId('countdown-toggle-btn').click();
    await page.getByTestId('countdown-toggle-btn').click();
    await page.getByTestId('start-capture-btn').click();

    await expect(page.getByTestId('save-strip-btn')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('save-strip-btn')).toContainText('SAVE 384PX RECEIPT');

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('save-strip-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^moricut-thermal-zine-.*\.png$/);
  });

  test('connects two partners simultaneously in Socket.IO Live Two-City Room', async ({ browser }) => {
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    const p1 = await ctx1.newPage();
    const p2 = await ctx2.newPage();

    await p1.goto('/booth?mode=live_ldr&room=E2E-SYNC-2026');
    await p2.goto('/booth?mode=live_ldr&room=E2E-SYNC-2026');

    await expect(p1.getByText('2 online')).toBeVisible({ timeout: 10_000 });
    await expect(p2.getByText('2 online')).toBeVisible({ timeout: 10_000 });

    await ctx1.close();
    await ctx2.close();
  });

  test('switches Pinterest designer frames live and exposes laptop/external camera & mirror controls', async ({ page }) => {
    await page.goto('/booth');

    const stripFrame = page.getByTestId('booth-strip-frame');
    await expect(stripFrame).toHaveAttribute('data-frame-art', 'boarding-pass');

    // Switch to Scalloped Velvet Theater Ticket, Vintage Newspaper, and Denim Instant presets
    await page.getByTestId('frame-preset-theater-ticket').click();
    await expect(stripFrame).toHaveAttribute('data-frame-art', 'theater-ticket');

    await page.getByTestId('frame-preset-vintage-newsprint').click();
    await expect(stripFrame).toHaveAttribute('data-frame-art', 'vintage-newsprint');

    await page.getByTestId('frame-preset-denim-instant').click();
    await expect(stripFrame).toHaveAttribute('data-frame-art', 'denim-instant');

    // Camera device selector & mirror toggle are always accessible
    await expect(page.getByTestId('webcam-device-select')).toBeVisible();
    await expect(page.getByTestId('mirror-toggle-btn')).toBeVisible();
    await page.getByTestId('mirror-toggle-btn').click();
  });
});
