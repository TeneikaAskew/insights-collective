// Built-app recovery, using only the lane's owned disposable backend and bound assets.
import { test, expect, UNDER_OWN_CONFIG, NOT_OWN_CONFIG_REASON, cards, ANON_TITLES } from './support';

test.skip(!UNDER_OWN_CONFIG, NOT_OWN_CONFIG_REASON);
for (const pathname of ['/courses', '/course-list']) {
  test(`catalog chunk recovery preserves ${pathname} query/fragment on keyboard reload`, async ({ page, net }) => {
    const url = `${pathname}?recovery=once#catalog`;
    let documents = 0;
    const navigation = (request: import('@playwright/test').Request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    };
    page.on('request', navigation);
    try {
      await net.rejectCatalogChunkOnce();
      await page.goto(url);
      await expect(page.getByRole('heading', { name: 'Course catalog unavailable' })).toBeVisible();
      const initialUrl = page.url();
      const identity = await page.evaluate(() => {
        const id = crypto.randomUUID();
        Object.assign(window, { catalogDocumentIdentity: id });
        return id;
      });
      // No navigation before user intent, including across two rendered frames.
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(documents).toBe(1);
      const reload = page.getByText('Reload this page', { exact: true });
      // Reach the actual control by keyboard; do not dispatch a synthetic click.
      for (let i = 0; i < 30 && !(await reload.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
      await expect(reload).toBeFocused();
      await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')]);
      await expect(page).toHaveURL(initialUrl);
      expect(await page.evaluate(() => (window as Window & { catalogDocumentIdentity?: string }).catalogDocumentIdentity)).not.toBe(identity);
      await expect(cards(page)).toHaveCount(ANON_TITLES.length);
      await expect(page.getByRole('heading', { name: 'Course catalog unavailable' })).toHaveCount(0);
      expect(net.courseResponses.length).toBeGreaterThan(0);
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(documents).toBe(2);
    } finally {
      page.off('request', navigation);
      // The fixture unregisters the route and verifies exactly one consumed fault,
      // including when an assertion fails. It never suppresses page errors.
    }
  });
}
