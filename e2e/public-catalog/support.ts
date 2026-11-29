// ABOUTME: Shared fixture for the anonymous public-catalog specs on top of the qualified lesson-editor egress boundary (the
// ABOUTME: boundary and proxy modules, imported as-is, blob-pinned): fails on any foreign attempt and on page errors.
import { test as base, expect, type Page, type Request, type Response } from '@playwright/test';
import { allowedOrigins, installBoundary, type Boundary } from '../lesson-editor/egress-boundary';
import { startEgressProxy, type EgressProxy } from '../lesson-editor/egress-proxy';
// @ts-expect-error: plain ESM data module without type declarations
import { COURSES, MODULES } from '../../scripts/public-catalog-fixture/fixtures.mjs';
// @ts-expect-error: plain ESM helper without type declarations
import { loadProvenance } from '../../scripts/public-catalog-fixture/served-provenance.mjs';
// @ts-expect-error: plain ESM helper without type declarations
import { createResponseBinder } from '../../scripts/public-catalog-fixture/response-binding.mjs';
// @ts-expect-error: plain ESM helper without type declarations
import { catalogFailureAdmission } from '../../scripts/public-catalog-fixture/catalog-failure.mjs';
// @ts-expect-error: plain ESM helper without type declarations
import { check } from '../../scripts/public-catalog-fixture/failed-check.mjs';

export type FixtureCourse = { id: string; title: string; category: string; estimated_hours: number | null; duration: number | null; published: boolean; status: string; created_at: string; visibility: string };
export const FIXTURE: FixtureCourse[] = COURSES;
export const FIXTURE_MODULES: { id: string; course_id: string; title: string; published: boolean; visibility: string }[] = MODULES;
export const API_ORIGIN = new URL(process.env.PUBLIC_ACCEPT_API_URL || 'http://127.0.0.1:54321').origin;
export const byTitle = (t: string) => FIXTURE.find((c) => c.title === t)!;
/** Anonymous catalog, newest first: what the current policy plus the page's published filter should list. */
export const ANON_TITLES = FIXTURE.filter((c) => c.published).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((c) => c.title);

/** True only under playwright.public-catalog.config.ts, which sets the flag at load. Each spec file skips itself otherwise. */
export const UNDER_OWN_CONFIG = process.env.PUBLIC_ACCEPT_OWN_CONFIG === '1';
export const NOT_OWN_CONFIG_REASON = 'public-catalog specs run only under playwright.public-catalog.config.ts (its pins, guards and empty storage)';

/** The lane's two allowed origins: the served app and the local API. Nothing else is reachable, loopback included. */
export const APP_ORIGIN = new URL(process.env.PUBLIC_ACCEPT_BASE_URL || 'http://127.0.0.1:4173').origin;
const ALLOWED = () => allowedOrigins(APP_ORIGIN, API_ORIGIN);

/** The egress boundary, always fully on (no control modes in this lane). The worker's browser is a plain Playwright launch
 *  (no chromiumSandbox, like the roster, builder and gradebook lanes) of the pinned headless shell from the config's
 *  launchOptions, routed through the allowlist proxy with loopback forced through it (`<-loopback>`). Every context gets the
 *  route/WebSocket/observation boundary; any page-level violation fails the test and every proxy refusal is recorded.
 *  (main's lesson-editor egress test fixture is not used: its browser launches with the Chromium sandbox ON, which
 *  only the lesson-editor lane's sealed container supports.) */
const boundaryTest = base.extend<{ boundary: Boundary }, { egressProxy: EgressProxy }>({
  egressProxy: [
    // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their (empty) dependencies
    async ({}, use) => {
      const p = await startEgressProxy(ALLOWED());
      await use(p);
      await p.close();
    },
    { scope: 'worker' },
  ],
  browser: [
    async ({ playwright, launchOptions, egressProxy }, use) => {
      const b = await playwright.chromium.launch({ ...launchOptions, proxy: { server: egressProxy.url, bypass: '<-loopback>' } });
      await use(b);
      await b.close();
    },
    { scope: 'worker' },
  ],
  boundary: [
    async ({ context, egressProxy }, use) => {
      const b = await installBoundary(context, ALLOWED());
      const refusedBefore = egressProxy.refused.length;
      await use(b);
      const refused = egressProxy.refused.slice(refusedBefore);
      base.info().annotations.push({ type: 'egress', description: JSON.stringify({ violations: b.violations, proxyRefused: refused }) });
      // Page-level violations fail the test. Proxy refusals were PREVENTED (nothing was forwarded) and are recorded; most are
      // Chromium's own background traffic that page.route() never sees.
      expect(b.violations, 'egress boundary violations').toEqual([]);
    },
    { auto: true },
  ],
});

/** There is one tier. The egress boundary (resolver, allowlist proxy with loopback forced through, route/WebSocket filter,
 *  redirect and service-worker observation) PREVENTS every foreign request, and every attempt FAILS the test, including the
 *  product's cdn.gpteng.co script and i.pravatar.cc avatars. There is no tolerated-third-party list. */
type Fixtures = { net: { requests: string[]; offOrigin: string[]; courseResponses: Response[]; unbound: string[]; rejectCatalogChunkOnce: () => Promise<void> } };

/** Every response the browser actually receives from the app origin must be bound to the reviewed hermetic provenance:
 *  a pinned manifest file hashes to its pin, an SPA route or `/` hashes to the served index, anything else is UNBOUND. */
let PROV: { files: Record<string, string>; served_index_sha256: string } | null = null;
function provenance() {
  if (!PROV) {
    const r = loadProvenance(process.env.PUBLIC_ACCEPT_SERVED_DIR);
    if (r.error) throw new Error(`PUBLIC_CATALOG_E_SERVED_${r.error}`);
    PROV = r.prov;
  }
  return PROV!;
}

/** Bounded drain for the response-binding boundary. An unanswered app request or an unfinished body reduction at this
 *  deadline makes the frozen result INCOMPLETE, which is a refusal, never a pass. */
export const BINDING_SETTLE_MS = 5000;

export const test = boundaryTest.extend<Fixtures>({
  net: async ({ context, page, baseURL, boundary }, use, testInfo) => {
    void boundary; // the auto boundary fixture is installed first and fails the test on any violation
    const allowed = new Set([new URL(baseURL!).origin, API_ORIGIN]);
    const prov = provenance();
    const appOrigin = new URL(baseURL!).origin;
    let admission: ReturnType<typeof catalogFailureAdmission> | undefined;
    let faultRoute: ((route: import('@playwright/test').Route) => Promise<void>) | undefined;
    const failedRequests: Request[] = [];
    const onFailed = (r: Request) => { if (new URL(r.url()).origin === appOrigin) failedRequests.push(r); };
    const net = { rejectCatalogChunkOnce: async () => {
      if (admission) throw new Error('CATALOG_FAULT_ALREADY_ARMED');
      admission = catalogFailureAdmission(appOrigin, prov);
      let consumed = false;
      faultRoute = async (route: import('@playwright/test').Route) => {
        if (consumed) return route.fallback();
        admission!.claim(route.request(), page.mainFrame());
        consumed = true;
        await route.abort('failed');
      };
      await page.route(admission.url, faultRoute);
    }, requests: [] as string[], offOrigin: [] as string[], courseResponses: [] as Response[], unbound: [] as string[] };
    const errors: string[] = [];
    // Capture boundary: CONTEXT-wide (every page, popup and secondary page), attached before the spec navigates.
    const binder = createResponseBinder(context, { appOrigin, prov });
    const onRequest = (r: Request) => {
      if (/^(data|blob|about):/.test(r.url())) return;
      const u = new URL(r.url());
      net.requests.push(`${r.method()} ${u.origin}${u.pathname}`);
      if (!allowed.has(u.origin)) net.offOrigin.push(u.origin);
    };
    const onResponse = (r: Response) => {
      const u = new URL(r.url());
      if (u.origin === API_ORIGIN && u.pathname === '/rest/v1/courses' && r.request().method() === 'GET') net.courseResponses.push(r);
    };
    const onPageError = () => errors.push('pageerror');
    const extraPages: Page[] = [];
    const onPage = (p: Page) => { extraPages.push(p); p.on('pageerror', onPageError); };
    context.on('requestfailed', onFailed);
    context.on('request', onRequest); context.on('response', onResponse); context.on('page', onPage);
    page.on('pageerror', onPageError);
    let frozen: Awaited<ReturnType<typeof binder.freeze>>;
    try {
      await use(net);
    } finally {
      // Runs on use() failure too: drain, close intake, detach every listener, freeze, before any assertion reads it.
      frozen = await binder.freeze(BINDING_SETTLE_MS);
      context.off('requestfailed', onFailed);
      if (admission && faultRoute) await page.unroute(admission.url, faultRoute);
      context.off('request', onRequest); context.off('response', onResponse); context.off('page', onPage);
      page.off('pageerror', onPageError);
      for (const p of extraPages) p.off('pageerror', onPageError);
    }
    net.unbound.push(...frozen.unbound);
    // A failed teardown check is named by its fixed net_* title as a test annotation (failed-check.mjs), because the JSON
    // reporter drops test.step steps made in fixture teardown; pw-summary.mjs exports only that title, never the values.
    await check(testInfo, 'net_settled', async () => {
      expect({ unfinished: frozen.unfinished, timedOut: frozen.timedOut, late: frozen.late },
        'the response-binding capture settled completely inside its bound (incomplete is a refusal)').toEqual({ unfinished: 0, timedOut: false, late: 0 });
    });
    await check(testInfo, 'net_app_failed', async () => {
      if (admission) admission.verify(failedRequests, frozen.failed);
      else expect(frozen.failed, 'no app-origin request failed without a response').toEqual([]);
    });
    await check(testInfo, 'net_unbound', async () => { expect(frozen.unbound, 'every app-origin response is bound to the hermetic provenance').toEqual([]); });
    await check(testInfo, 'net_foreign', async () => { expect(net.offOrigin, 'no foreign request attempt').toEqual([]); });
    await check(testInfo, 'net_pageerror', async () => { expect(errors, 'no uncaught page errors').toEqual([]); });
  },
});
export { expect };

/** Waits for the page's own GET of the catalog and returns the rows the API actually served. */
export async function catalogRows(page: Page, path: string): Promise<{ title: string }[]> {
  const res = page.waitForResponse((r) => r.url().startsWith(`${API_ORIGIN}/rest/v1/courses`) && r.request().method() === 'GET' && /published=eq\.true/.test(r.url()));
  await page.goto(path);
  const r = await res;
  expect(r.status(), 'catalog GET status').toBe(200);
  return r.json();
}

export const cards = (page: Page) => page.locator('main button:has(h3)').filter({ visible: true });
export const cardTitles = async (page: Page) => (await cards(page).locator('h3').allTextContents()).map((t) => t.trim());
export const card = (page: Page, title: string) => cards(page).filter({ has: page.locator('h3', { hasText: title }) });
export const categoryTrigger = (page: Page) => page.getByRole('combobox', { name: 'Category' }).filter({ visible: true });

/** The exact "Estimated time" value nodes inside a scope: each visible element whose sr-only label is "Estimated time:", read
 *  as its whole normalized text. An independent oracle: it compares against literal strings, never the product formatter. */
export async function estimatedTimeNodes(scope: ReturnType<Page['locator']>): Promise<string[]> {
  return scope.locator('span.sr-only').evaluateAll((els) => els
    .filter((e) => (e.textContent ?? '').trim() === 'Estimated time:' && e.parentElement && e.parentElement.checkVisibility())
    .map((e) => (e.parentElement!.textContent ?? '').replace(/\s+/g, ' ').trim()));
}
