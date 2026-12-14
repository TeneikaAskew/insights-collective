// ABOUTME: Live catalog and active-player acceptance for the published AI Game Lab workshop.
// ABOUTME: Enrolls the existing E2E member if needed; never confirms a checkpoint or creates project records.

import { test, expect } from '../fixtures/page-helpers';

const COURSE_ID = 'a17e0000-0000-4000-8000-000000000045';
const MODULE_ID = 'a17e0000-0000-4000-8000-000000000001';
const IMAGINE_ID = 'a17e0000-0000-4000-8000-000000000101';
const TITLE = 'Build Your First AI Game — Gemini to Antigravity';

test.describe('AI Game Lab course', () => {
  test('is discoverable in the real catalog and opens its public course detail', async ({ page }) => {
    await page.goto('/courses');
    await page.getByPlaceholder('Search courses').fill(TITLE);
    const card = page.getByRole('heading', { name: TITLE, exact: true });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(new RegExp(`/courses/${COURSE_ID}$`));
    await expect(page.getByText(/45-minute guided, beginner-friendly workshop/).first()).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Enroll for free', exact: true })
        .or(page.getByRole('link', { name: 'Continue learning', exact: true }))
        .first(),
    ).toBeVisible();
  });

  test('personalizes real lesson prompts for presets and custom games without completing on navigation', async ({ page }) => {
    await page.goto(`/courses/${COURSE_ID}`);
    const enroll = page.getByRole('button', { name: 'Enroll for free', exact: true });
    const continueLearning = page.getByRole('link', { name: 'Continue learning', exact: true });
    await expect(enroll.or(continueLearning).first()).toBeVisible();
    if (await enroll.isVisible().catch(() => false)) {
      await enroll.click();
      await expect(page.getByText('Successfully enrolled!')).toBeVisible();
    }

    await page.goto(`/courses/${COURSE_ID}/learn/${MODULE_ID}/${IMAGINE_ID}`);
    await expect(page.getByTestId('guided-lesson-imagine')).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(5);

    await page.getByText('Reaction Rush', { exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Editable Gemini prompt' })).toHaveValue(/Reaction Rush/);

    await page.getByText('Custom Game', { exact: true }).click();
    await page.getByLabel('Your game name').fill('Shape Sort Sprint');
    await page.getByLabel('What does the player do?').fill('Sort shapes into matching bins before time runs out.');
    await expect(page.getByRole('textbox', { name: 'Editable Gemini prompt' })).toHaveValue(/Shape Sort Sprint/);
    await expect(page.getByRole('textbox', { name: 'Editable Gemini prompt' })).toHaveValue(/Sort shapes into matching bins/);

    const save = page.getByRole('button', { name: /Confirm and save checkpoint|Checkpoint completed/ });
    await expect(save).toBeVisible();
    await expect(page.getByText('Illustration, not a current product screenshot.')).toBeVisible();

    const progressWrites: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/content_item_progressions') && ['POST', 'PATCH'].includes(request.method())) {
        progressWrites.push(request.method());
      }
    });
    await page.getByRole('button', { name: 'Continue to the next lesson without completing this one' }).click();
    await expect(page).toHaveURL(/000000000102$/);
    expect(progressWrites).toEqual([]);
  });
});
