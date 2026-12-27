// ABOUTME: The Game Plan for a signed-out visitor (chromium-public): the guide and its PDF need no account.
// ABOUTME: Lives apart from game-plan.spec.ts so signed-out assertions never race a restored session.

import { test, expect } from '../fixtures/page-helpers';
import { goto } from '../fixtures/page-helpers';

test.describe('The Game Plan (signed out)', () => {
  test('reads section by section without signing in', async ({ page }) => {
    await goto(page, '/resources/game-plan');

    await expect(page).toHaveURL(/\/resources\/game-plan$/);
    await expect(page.getByRole('heading', { level: 1, name: 'The Game Plan' })).toBeVisible({ timeout: 20_000 });

    await page.getByRole('link', { name: /start the plan/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Conference Selection' })).toBeVisible();

    const pager = page.getByRole('navigation', { name: /previous and next/i });
    await pager.getByRole('link', { name: /Next\s*Self-Inventory/ }).click();
    await expect(page).toHaveURL(/\/resources\/game-plan\/self-inventory$/);
  });

  test('offers the PDF without signing in', async ({ page }) => {
    await goto(page, '/resources/game-plan');
    await expect(page.getByTestId('game-plan-download')).toHaveAttribute('href', '/downloads/the-game-plan.pdf');

    const res = await page.request.get('/downloads/the-game-plan.pdf');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
  });
});
