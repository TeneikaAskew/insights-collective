#!/usr/bin/env node
// ABOUTME: Removes the Round 4 private QA fixture by exact IDs through the QA instructor's normal authenticated API.
// ABOUTME: Run only after the independent retest: E2E_TEST_PASSWORD=... node scripts/qa/round4-fixture-cleanup.mjs [--dry-run]
const URL_ = 'https://siuqvhscuiycvdrtiqsh.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpdXF2aHNjdWl5Y3ZkcnRpcXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQyMDU0MTUsImV4cCI6MjA1OTc4MTQxNX0.CbAWzKbUfbqYKAZr93jAQm8z8chbNoTe0EnK-E_4u9w';
const FIXTURE = {
  course: '2b03903a-5d2b-45e8-a2f0-5df2d35f45d2',
  module: '5f632493-4b5e-48cc-b20c-534b1a911eb7',
  lessons: ['7401f489-af13-4722-b090-3909e0205a09', '95780c3a-40f8-47f7-a3ae-28a807b9a3de'],
};
const dryRun = process.argv.includes('--dry-run');
const password = process.env.E2E_INSTRUCTOR_PASSWORD || process.env.E2E_TEST_PASSWORD;
if (!password) { console.error('Set E2E_TEST_PASSWORD (process env) for e2e-instructor@insightscollective.org.'); process.exit(2); }
const auth = await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'e2e-instructor@insightscollective.org', password }) });
if (!auth.ok) { console.error(`QA instructor sign-in failed (HTTP ${auth.status}).`); process.exit(2); }
const { access_token: token } = await auth.json();
const call = async (method, path) => {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: ANON, authorization: `Bearer ${token}`, prefer: 'return=representation' } });
  const body = await r.json().catch(() => null);
  return { status: r.status, rows: Array.isArray(body) ? body.length : 0 };
};
const steps = [
  ['content_item_progressions', `content_item_progressions?content_item_id=in.(${FIXTURE.lessons.join(',')})`],
  ['content_items', `content_items?id=in.(${FIXTURE.lessons.join(',')})&course_id=eq.${FIXTURE.course}`],
  ['modules', `modules?id=eq.${FIXTURE.module}&course_id=eq.${FIXTURE.course}`],
  ['courses', `courses?id=eq.${FIXTURE.course}&published=eq.false`],
];
for (const [label, path] of steps) {
  const r = await call(dryRun ? 'GET' : 'DELETE', path);
  console.log(`${dryRun ? 'would remove' : 'removed'} ${label}: HTTP ${r.status}, ${r.rows} row(s)`);
}
