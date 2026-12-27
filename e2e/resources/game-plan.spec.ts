// ABOUTME: The Game Plan guide for a signed-in member: resources entry point, paging, contents, progress and the PDF.
// ABOUTME: The page is static content, so these run against the real app with no stubbing.

import { test, expect } from '../fixtures/page-helpers';
import { goto } from '../fixtures/page-helpers';
import { Routes } from '../helpers/route-helpers';

const BASE = '/resources/game-plan';
const TOTAL = 16;

test.describe('The Game Plan (member)', () => {
  test('is linked from Resources and opens on its overview', async ({ page }) => {
    await goto(page, Routes.resources);
    await page.getByRole('link', { name: /The Game Plan: conference networking guide/ }).click();

    await expect(page).toHaveURL(new RegExp(`${BASE}$`));
    await expect(page.getByRole('heading', { level: 1, name: 'The Game Plan' })).toBeVisible();
    for (const chapter of ['The Arena', 'Your Strategy', 'The Teams', 'Game Time!']) {
      await expect(page.getByRole('heading', { level: 2, name: new RegExp(chapter) })).toBeVisible();
    }
  });

  test('pages through sections with Next, Previous and the arrow keys', async ({ page }) => {
    await goto(page, BASE);
    await page.getByRole('link', { name: /start the plan/i }).click();

    await expect(page).toHaveURL(new RegExp(`${BASE}/conference-selection$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Conference Selection' })).toBeVisible();
    await expect(page.getByTestId('game-plan-position')).toHaveText(`Section 1 of ${TOTAL}`);

    const pager = page.getByRole('navigation', { name: /previous and next/i });
    await pager.getByRole('link', { name: /Next\s*Self-Inventory/ }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/self-inventory$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Self-Inventory' })).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('heading', { level: 1, name: 'Perform a Gap Analysis' })).toBeVisible();
    await expect(page.getByTestId('game-plan-position')).toHaveText(`Section 3 of ${TOTAL}`);

    await page.keyboard.press('ArrowLeft');
    await expect(page).toHaveURL(new RegExp(`${BASE}/self-inventory$`));

    // Browser back follows the same history the reader built.
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Perform a Gap Analysis' })).toBeVisible();
  });

  test('jumps to any section from the contents and survives a reload on a deep link', async ({ page }) => {
    await goto(page, BASE);
    // Below the lg breakpoint the contents sit behind an "All sections" toggle.
    const narrow = (page.viewportSize()?.width ?? 1280) < 1024;
    if (narrow) await page.getByRole('button', { name: 'All sections' }).click();
    const contents = page.locator('nav[aria-label="Game Plan sections"]:visible');
    await contents.getByRole('link', { name: 'Target Companies' }).click();

    await expect(page).toHaveURL(new RegExp(`${BASE}/target-companies$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Target Companies' })).toBeVisible();
    await expect(page.locator('table:visible')).toContainText('Accenture');

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Target Companies' })).toBeVisible();
  });

  test('remembers checked-off sections across a reload', async ({ page }) => {
    await goto(page, `${BASE}/elevator-spiel`);
    await expect(page.getByTestId('game-plan-progress')).toHaveText(`0 of ${TOTAL} sections done`);

    await page.getByRole('checkbox', { name: /mark this section as done/i }).click();
    await expect(page.getByTestId('game-plan-progress')).toHaveText(`1 of ${TOTAL} sections done`);

    await page.reload();
    await expect(page.getByTestId('game-plan-progress')).toHaveText(`1 of ${TOTAL} sections done`);
    await expect(page.getByRole('checkbox', { name: /done/i })).toBeChecked();

    await goto(page, BASE);
    await expect(page.getByRole('link', { name: 'Continue: Elevator Spiel' })).toBeVisible();
  });

  test('sends an unknown section back to the overview', async ({ page }) => {
    await goto(page, `${BASE}/no-such-section`);
    await expect(page).toHaveURL(new RegExp(`${BASE}$`));
    await expect(page.getByRole('heading', { level: 1, name: 'The Game Plan' })).toBeVisible();
  });

  test('loads every image in the guide', async ({ page }) => {
    await goto(page, `${BASE}/all`);
    await expect(page.getByRole('heading', { level: 2, name: 'Off Season' })).toBeVisible();

    const images = page.locator('main img[src^="/game-plan/"]');
    await expect(images).toHaveCount(7);
    const srcs = await images.evaluateAll((els) => els.map((el) => (el as HTMLImageElement).getAttribute('src')!));
    for (const src of srcs) {
      const res = await page.request.get(src);
      expect(res.status(), src).toBe(200);
      expect(res.headers()['content-type'], src).toContain('image/webp');
    }
  });

  test('downloads the PDF', async ({ page }) => {
    await goto(page, BASE);
    const download = page.getByTestId('game-plan-download');
    await expect(download).toBeVisible();

    const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
    expect(file.suggestedFilename()).toBe('The-Game-Plan.pdf');

    const res = await page.request.get('/downloads/the-game-plan.pdf');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
    expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');
  });
});
