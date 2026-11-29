// Prepared only: NOT browser/backend/RLS acceptance until executed in the qualified isolated quiz lane.
// Select this case alone on a fresh synthetic fixture; scenario 1d/1e is shared with historical R3.
// Use the existing guarded config/session fixture, real start + score services and read-only ledger.
// No new accounts, endpoints, migrations, policy changes, default-run wiring or cleanup path.
// FAULT(start-held-before-forward + score-held-before-forward); neither response nor scoring is fabricated.
import { test, expect, scenario, readLedger, expectFinalized, expectProgressRead, interactionShot, sent, LEARNER_ID, APPROVED_ORIGINS } from './session.fixture';
import { gotoReady, expectMounted } from './readiness';
import type { Page, Request, Route, Frame } from '@playwright/test';

const enabled = process.env.IC_I208_ACCEPTANCE === '1' && process.env.QLC_NO_EDGE !== '1';
test.skip(!enabled, 'Prepared case only; requires explicit real-Edge isolated single-case admission');

// One viewport per independently provisioned owned fixture; never loop over consumed attempts.
const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
} as const;
const selectedViewport = process.env.IC_I208_VIEWPORT;
if (enabled) {
  if (!selectedViewport || !Object.prototype.hasOwnProperty.call(viewports, selectedViewport)) {
    throw new Error('I208 requires IC_I208_VIEWPORT=desktop|tablet|mobile and a fresh owned fixture');
  }
  test.use({ viewport: viewports[selectedViewport as keyof typeof viewports] });
}


async function selectCurriculumQuiz(page: Page, name: string) {
  const opener = page.getByRole('button', { name: 'Open curriculum', exact: true });
  if (await opener.isVisible()) await opener.click();
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Close curriculum', exact: true })).toHaveCount(0);
}

function gate() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release };
}

// Matching is exact and purely inspectable; every nonmatch retains the context boundary.
export function ownedPostBody(req: Request, origin: string, endpoint: string, frame: Frame) {
  const url = new URL(req.url());
  if (url.origin !== origin || url.pathname !== endpoint || url.search || url.hash || url.username || url.password
      || req.method() !== 'POST' || req.frame() !== frame) return null;
  try { return req.postDataJSON(); } catch { return null; }
}

test('I208 pending-start submit survives A-to-B-to-A remount through real scoring settlement', async ({ learner: page, net }) => {
  const a = scenario('1d'), b = scenario('1e');
  const start = gate(), score = gate();
  let startHeld = false, scoreHeld = false;
  let startRequests = 0, scoreRequests = 0;
  const api = new URL(process.env.VITE_SUPABASE_URL!);
  expect(['127.0.0.1', 'localhost']).toContain(api.hostname);
  expect(APPROVED_ORIGINS.has(api.origin)).toBe(true);
  const startUrl = `${api.origin}/rest/v1/rpc/start_quiz_attempt`;
  const scoreUrl = `${api.origin}/functions/v1/score-quiz`;
  const holds = new Set<Promise<void>>();
  const waitThenFallback = (route: Route, barrier: Promise<void>) => {
    const pending = (async () => { await barrier; await route.fallback(); })();
    holds.add(pending);
    return pending.finally(() => holds.delete(pending));
  };
  // Fail before any learner action if this fixture was already consumed.
  const beforeA = readLedger(a.quiz, 'I208-A-before');
  const beforeB = readLedger(b.quiz, 'I208-B-before');
  expect(beforeA.attempts).toEqual([]); expect(beforeA.answers).toEqual([]); expect(beforeA.progress).toEqual([]);
  expect(beforeB.attempts).toEqual([]); expect(beforeB.answers).toEqual([]); expect(beforeB.progress).toEqual([]);
  const startHandler = async (route: Route) => {
    const body = ownedPostBody(route.request(), api.origin, '/rest/v1/rpc/start_quiz_attempt', page.mainFrame());
    if (body?.p_quiz_id !== a.quiz) return route.fallback();
    startRequests++; startHeld = true;
    await waitThenFallback(route, start.promise);
  };
  const scoreHandler = async (route: Route) => {
    const body = ownedPostBody(route.request(), api.origin, '/functions/v1/score-quiz', page.mainFrame());
    if (!body || typeof body.submissionId !== 'string') return route.fallback();
    // Independent readback is scoped by the ledger to A and the fixture learner.
    const rows = readLedger(a.quiz, 'I208-A-score-identity').attempts;
    if (rows.length !== 1 || rows[0].id !== body.submissionId) return route.fallback();
    scoreRequests++; scoreHeld = true;
    await waitThenFallback(route, score.promise);
  };
  try {
    await page.route(startUrl, startHandler);
    await page.route(scoreUrl, scoreHandler);
    await gotoReady(page, a.url, 'I208-open-A');
    // A document identity witness survives SPA selection but not a document reload.
    const documentIdentity = await page.evaluate(() => {
      (window as unknown as Record<string, unknown>).__i208Document = 'I208-owned-document';
      return performance.timeOrigin;
    });
    const expectSameDocument = async () => {
      expect(await page.evaluate(() => ({
        origin: performance.timeOrigin,
        witness: (window as unknown as Record<string, unknown>).__i208Document,
      }))).toEqual({ origin: documentIdentity, witness: 'I208-owned-document' });
    };
    await page.getByRole('radio', { name: 'Four', exact: true }).click();
    await expect.poll(() => startHeld, { timeout: 15000 }).toBe(true);
    await page.getByRole('button', { name: /^next/i }).click();
    await page.getByRole('radio', { name: 'Blue', exact: true }).click();
    const submit = page.getByRole('button', { name: /submit quiz/i });
    await submit.click();
    await expect(submit).toBeDisabled();
    // A second real pointer action on the disabled native control is rejected by
    // the browser. This is not a forced click or a fabricated second handler intent.
    const box = await submit.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(submit).toBeDisabled();
    expect(startRequests).toBe(1);
    expect(scoreRequests).toBe(0);
    expect(readLedger(a.quiz, 'I208-A-duplicate-submit-held').attempts).toEqual([]);
    await selectCurriculumQuiz(page, 'QLC R3 slow start B');
    await expectMounted(page, 'I208-mounted-B', { item: b.item });
    await selectCurriculumQuiz(page, 'QLC R3 slow start A');
    // Heading establishes the returning React selection; do not require a ready player while settlement is pending.
    await expect(page.getByRole('heading', { name: 'QLC R3 slow start A', exact: true, level: 1 })).toBeVisible();
    await expectSameDocument();
    await expect(page.getByTestId('quiz-player-loading')).toBeVisible();
    await expect(page.getByTestId('quiz-player-review')).toHaveCount(0);
    expect(readLedger(a.quiz, 'I208-A-start-still-held').attempts).toEqual([]);
    expect(sent(net, 'score')).toHaveLength(0);
    await interactionShot(page, 'I208-returned-pending');
    start.release();
    await expect.poll(() => scoreHeld, { timeout: 15000 }).toBe(true);
    expect(readLedger(a.quiz, 'I208-A-before-score').attempts.map((row) => row.state)).toEqual(['pending_review']);
    await expect(page.getByTestId('quiz-player-loading')).toBeVisible();
    await expect(page.getByTestId('quiz-player-review')).toHaveCount(0);
    score.release();
    await expect(page.getByTestId('quiz-player-review')).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('2 / 2 points')).toBeVisible();
    await expectSameDocument();
    await expectProgressRead(a, 'I208-A-progress');
    const afterA = readLedger(a.quiz, 'I208-A-final');
    expectFinalized(afterA, a, [{ attempt: 1, q1: a.four, q2: a.blue }]);
    const afterB = readLedger(b.quiz, 'I208-B-final');
    expect(afterB.attempts).toEqual(beforeB.attempts);
    expect(afterB.answers).toEqual(beforeB.answers);
    expect(afterB.progress).toEqual(beforeB.progress);
    expect(afterA.course.enrollments).toBe(beforeA.course.enrollments);
    expect(afterA.course.certificates).toBe(beforeA.course.certificates);
    expect(sent(net, 'start')).toHaveLength(1);
    expect(sent(net, 'score')).toHaveLength(1);
    expect(startRequests).toBe(1); expect(scoreRequests).toBe(1);
    // Exclude only CORS preflights; require exactly one actual progression write,
    // and correlate both its payload and its completion to this Request object.
    const progress = sent(net, 'progress').filter((e) => e.req.method() !== 'OPTIONS');
    expect(progress).toHaveLength(1);
    const request = progress[0].req, url = new URL(request.url());
    expect(url.origin).toBe(api.origin);
    expect(url.pathname).toBe('/rest/v1/content_item_progressions');
    expect(request.method()).toBe('POST');
    const body = request.postDataJSON();
    const rows = Array.isArray(body) ? body : [body];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ user_id: LEARNER_ID, content_item_id: a.item, workflow_state: 'read' });
    await expect.poll(() => {
      const completed = net.filter((e) => e.req === request && e.phase !== 'sent');
      return completed.length === 1 && completed[0].phase === 'done'
        && completed[0].status! >= 200 && completed[0].status! < 300;
    }, { timeout: 20000 }).toBe(true);
    expect(sent(net, 'progress').filter((e) => e.req.method() !== 'OPTIONS').map((e) => e.req)).toEqual([request]);
    await interactionShot(page, 'I208-graded-review');
  } finally {
    // Release both barriers even when an assertion fails; the owning fixture retains teardown responsibility.
    start.release(); score.release();
    try {
      await page.unroute(startUrl, startHandler);
    } finally {
      try { await page.unroute(scoreUrl, scoreHandler); }
      finally { await Promise.allSettled([...holds]); }
    }
  }
});

// Baseline sensitivity gate (UNRUN): execute this same selected case with independent
// fresh owned fixtures on pre-fix 2f402547bc2197c06a49cb00b11414d6af5fb108 and exact
// #208 1dfa471661aaccd955a17e881a9031c5f5150b1b, retaining identical runner/closure pins.
// Require both reached barriers; infrastructure/setup failures are not causal failures.
// Expected pre-fix failure: returning A becomes ready/in-progress before scoring settles
// or does not reach review after settlement without reload. Exact #208 must satisfy all
// assertions. This is a planned comparison, not a recorded browser result or main integration.
// Loading/review assertions prove UI eligibility only; they do not assert absence of every
// backend GET. The ledger is independent real readback only in the admitted fixture lane.
