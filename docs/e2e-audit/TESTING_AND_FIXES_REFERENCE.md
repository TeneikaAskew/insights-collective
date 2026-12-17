# Browser Testing, Schema/Data Audit & Fixes Reference

**Last verified:** 2026-12-16 (commit base `bdf049b` + fixes below)
**Scope:** Playwright E2E suite, local isolated Supabase stack, ESLint/CI status, database/table data gaps, and prioritized backlog of remaining fixes.

---

## 1. Issues Fixed in This Pass

| Area | File(s) | Root Cause | Fix Applied |
| --- | --- | --- | --- |
| **CI Lint Blocker** | `src/utils/csv.ts`, `src/utils/__tests__/csv.test.ts` | `neutralizeFormula` used `/^[\s\x00-\x1f]*[=+\-@]/`, triggering ESLint `no-control-regex` (1 error) and failing `CI/CD Pipeline` on every push to `main`. | Replaced control-character regex with an explicit `charCodeAt(i) <= 0x1f \|\| /\s/.test(s[i])` prefix scan; added unit tests for whitespace and ASCII control prefixes. |
| **Firefox Auth Crash** | `src/integrations/supabase/client.ts` | `@supabase/auth-js`'s default `navigatorLock` calls `navigator.locks.request(..., { ifAvailable: true })` during `_autoRefreshTokenTick()` startup; Firefox surfaces the resulting `NavigatorLockAcquireTimeoutError` callback rejection as an unhandled `pageerror`, failing all 22 `firefox` Playwright tests. | Configured `auth.lock: processLock` (exported by `@supabase/supabase-js`) so auth locking stays in-process without triggering Firefox's LockManager callback bug. |
| **Career Pathway Empty-Write** | `src/pages/CareerPathway.tsx`, `src/pages/__tests__/CareerPathway.test.tsx` | Clicking **Start over** on a fresh account with no saved rows unconditionally sent `PATCH career_pathway_answers`, returning `content-range: */0` and triggering `createInstrumentedFetch`'s structural `empty-write` error. | Check `answersRef.current` / `SELECT id ... LIMIT 1` before issuing `.update({ is_reset: true })`; added unit tests for both 0-row and existing-row resets. |
| **Legacy Route Parity** | `src/App.tsx` | `/assistant-interface` is declared as a legacy alias of `/assistants` in `src/config/pageManifest.ts`, but `src/App.tsx` mounted `<AssistantInterface />` directly instead of redirecting. This was masked in prod while `/assistants` was hidden in `page_visibility`, and broke `e2e/navigation/route-parity.spec.ts` whenever `/assistants` was visible. | Changed `/assistant-interface` to `<Navigate to="/assistants" replace />` to match `/career-agent`, `/code-practice`, `/mock-interviews`, `/messages`, and `/forums`. |
| **Hardcoded Prod URLs & User UUIDs in E2E** | `e2e/helpers/supabase-env.ts` + 21 E2E specs/helpers (`global-setup.ts`, `seed-check.ts`, `visibility-helpers.ts`, `signIn.ts`, `feedback-notifications`, `course-creation-full-coverage`, `course-messaging-e2e`, `messaging-notifications-hardening`, `real-signup-and-login`, `student-insights-instructor`, `admin-*`, `journeys/*`, etc.) | Four E2E specs hardcoded `https://siuqvhscuiycvdrtiqsh.supabase.co` and production user/submission UUIDs instead of reading `VITE_SUPABASE_URL` and resolving actors dynamically, causing `invalid_credentials` against isolated local stacks; `student-insights-instructor.spec.ts` hardcoded a hosted member UUID; `real-signup-and-login.spec.ts` did not fall back to `E2E_TEST_PASSWORD`; and 17 other E2E files duplicated the URL/anon key boilerplate. | Centralized URL, anon key, role credentials, and password sign-in in `e2e/helpers/supabase-env.ts`, replaced hardcoded user/submission UUIDs with dynamic session resolution / seeded IDs, and migrated all E2E specs and helpers to import from it. |
| **React Rules-of-Hooks Violations** | `src/pages/Dashboard.tsx`, `src/hooks/useAuth.ts`, `eslint.config.js` | `Dashboard.tsx` had an early `if (!isAuthenticated) return <Navigate ... />` above 8 React hooks (risking a hook-order crash on auth transitions); `useAuth.ts` called `useNavigate`/`useLocation` inside `try/catch`; and Playwright's fixture `use()` triggered 10 false-positive `rules-of-hooks` warnings in `e2e/`. | Moved the `Dashboard.tsx` unauthenticated redirect below all hooks and gated its effects on `isAuthenticated`; replaced `useSafeNavigation` in `useAuth.ts` with unconditional `useNavigate()`; and disabled `react-hooks/rules-of-hooks` for `e2e/**/*.ts` in `eslint.config.js`. |

### Verification Evidence (Post-Fix)
- `npm run lint`: **0 errors** (warnings reduced from 86 → 66; **0** `rules-of-hooks` warnings in `src/` and `e2e/`).
- `npm run typecheck`: **0 errors**.
- Full Vitest unit suite (`npx vitest run --exclude 'src/test/ci/**'`): **243 passed files, 2,627 passed tests, 1 skipped, 0 failed**.
- Production build against loopback (`npm run build` + `check-local-target.mjs dist dist`): **passed**.
- Playwright Chromium verification (17 specs across `chromium-public`, `chromium-member`, `chromium-instructor`, `chromium-admin`): **82 passed, 3 skipped, 0 failed**.
- Playwright `firefox` project (full project: `course-list.spec.ts` + `dashboard.spec.ts`): **22 passed, 1 skipped, 0 failed** (previously 0 passed / 22 failed).

---

## 2. Why Were Values Hardcoded (and What Actually Needs to Be)?

Nothing in E2E tests **needs** to hardcode the production Supabase URL or production user UUIDs:

- **What should NEVER be hardcoded in specs:**
  - `SUPABASE_URL` / `SUPABASE_ANON_KEY` — always import from `e2e/helpers/supabase-env.ts` (reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_ANON_KEY`).
  - User UUIDs (`e2e-instructor`, `e2e-member`, `e2e-journeys`, `e2e-admin`, or real user accounts like `david.rodriguez`) — local and hosted stacks generate different `auth.users.id` UUIDs. Resolve them from `signInRole()` / `signInWithPassword()` or RPC lookups (`course_contacts`).
  - Role emails/passwords — always use `getRoleCredentials(role)` so `E2E_TEST_PASSWORD` works uniformly.
- **Why the hosted fallback still exists in `src/config/security.ts` and `e2e/helpers/supabase-env.ts`:**
  - The app is a Lovable project; the public Supabase project URL and **anon** (publishable) key are intentionally safe to embed as fallbacks when `.env` is unset so `npm run dev` works out of the box. Row-Level Security (RLS) enforces authorization, not secrecy of the anon key.
  - Whenever `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` are set (e.g., local `supabase start` or a staging project), those env vars override the fallback.
- **What legitimately uses fixed deterministic UUIDs:**
  - Synthetic fixture records seeded by `e2e/fixtures/seed.sql` and `e2e/helpers/route-helpers.ts` (`TestIds`), such as reference course `660e8400-e29b-41d4-a716-446655440001`, quiz `aaaa1111-...`, survey `aaab7777-...`, rubric `eeee5555-...`, portfolio `ffff6666-...`, and AI Game Lab `a17e0000-...0045`. Deterministic fixture IDs keep seeds idempotent (`ON CONFLICT DO UPDATE`).
  - **Note on `scripts/local-db/local-preseed.sql`:** This file is intentionally **blob-pinned** by `src/test/ci/gbJobHolds.test.ts` (`expect(blob('scripts/local-db/local-preseed.sql')).toBe('f0151913221f42f35b16594b8135587980d30137')`). Do not edit it without updating the CI contract test in a dedicated PR.

---

## 3. Database Tables, Views, Policies & Data Issues

### A. Real Live Database / Schema Defects
1. **`public.quiz_analytics` view (broken in production)** — documented in `scripts/local-stack/schema/DIVERGENCES.md`:
   - In the live catalog, `quiz_analytics` is self-referencing, so `SELECT` raises Postgres `42P17` (infinite recursion).
   - Because it cannot be created from DDL, `scripts/local-stack/bootstrap.sh` omits it locally (where `SELECT` raises `42P01`).
   - **Recommended fix (requires `db-migrate.yml`):** Drop or replace `quiz_analytics` with a valid non-recursive view definition via a reviewed migration.
2. **`public.resources.created_by` column default** — documented in `DIVERGENCES.md`:
   - Live schema has a hardcoded production user UUID as column default; local snapshot drops that default (`NULL` if omitted).
3. **`storage.objects` RLS policies missing from local bootstrap snapshot**:
   - `scripts/local-stack/bootstrap.sh` replays `public` schema DDL/policies, not `storage.objects` policies.
   - Because `storage.objects` has RLS enabled with no matching `INSERT`/`SELECT` policies for `course-documents` locally, `node scripts/e2e/seed-submission-files.mjs` fails locally with `new row violates row-level security policy`, causing 4 attachment tests (`submission-attachments.spec.ts`, `bulk-attachment-download.spec.ts`) to fail on the local stack.
   - **Recommended fix:** Add a local-only storage policy seed script (similar to `scripts/local-stack/storage/`) or capture sanitized `storage.objects` policies into the local stack bootstrap.

### B. Hosted-Only Data Missing from the Local Synthetic Seed
When running the full Playwright suite against the isolated local stack (instead of the hosted project), the following specs fail solely because their tables are empty or hold minimal synthetic copy in `local-preseed.sql` + `e2e/fixtures/seed.sql`:

| Table / Data Source | Affected Specs (Count) | Why It Fails Locally |
| --- | --- | --- |
| `bls_wages` (empty) | `e2e/career/bls-wages-api.spec.ts` (3), `e2e/career/bls-wages.spec.ts` (7) | Expects 33 seeded BLS occupation wage rows (9 visible in default grid). |
| `storage.objects` (`course-documents`) | `e2e/assignments/submission-attachments.spec.ts` (3), `e2e/assignments/bulk-attachment-download.spec.ts` (1) | Local stack lacks `storage.objects` RLS policies needed by `seed-submission-files.mjs`. |
| `content_items` / `assignments` on hosted ref courses | `e2e/courses/course-platform-verification.spec.ts` (1), `e2e/journeys/real-course-journey.spec.ts` (2), `e2e/journeys/assignment-submission-feedback.spec.ts` (1), `e2e/journeys/certificate-generation.spec.ts` (1), `e2e/journeys/full-completion-sequence.spec.ts` (1) | Expects hosted lesson title `"What is Data Science?"`, description `"comprehensive introduction"`, hosted assignment UUID `24de9d6a-5110-4bb5-968c-5f8f6b143461`, and published content items on course `660e8400-...0002`. |
| `page_visibility` (empty) | `e2e/navigation/live-visibility-config.spec.ts` (2) | Asserts non-empty production `page_visibility` config and allowlisted hidden pages (`/assistants`, `/teneika-linkedin`). |
| `profiles.first_name` / `last_name` (NULL) | `e2e/instructor/student-insights-instructor.spec.ts` (1) | Frozen `local-preseed.sql` inserts `public.profiles(id)` without populating name columns. |
| `blog_posts` (empty) | `e2e/admin/admin-blog.spec.ts` (1) | Expects hosted post `"What Is Data Science?"`. |
| `calendar_events` / course due dates (empty) | `e2e/courses/course-calendar-sync.spec.ts` (1) | iCalendar feed returns valid `BEGIN:VCALENDAR...END:VCALENDAR` with 0 `VEVENT`/`SUMMARY` entries. |
| `career_path_courses` / skill mappings (empty) | `e2e/career/explore-data-careers.spec.ts` (1) | Expects > 0 linked courses in the Career Path tab. |
| `code_challenges` (empty) | `e2e/interview-prep-design/code-evaluation.spec.ts` (1) | Falls back to demo mode when no DB challenge row exists (and local stack has no external AI judge key). |
| Completion stats (`get_platform_stats`) | `e2e/landing/home-page.spec.ts` (1) | `Avg. Completion` renders `"—"` on empty synthetic completion stats. |

---

## 4. Why Were There ESLint Failures & Remaining Warnings?

### Blocking Error (Fixed)
- **`src/utils/csv.ts:10`** — `error: Unexpected control character(s) in regular expression: \x00, \x1f (no-control-regex)`.
  - Introduced when hardening CSV formula neutralization against ASCII control-character prefixes.
  - Because `test.yml` runs `lint` as a prerequisite gate before `test` and `build`, this single error blocked the entire `CI/CD Pipeline` on recent pushes. **Now fixed (0 ESLint errors).**

### Remaining ESLint Warnings (66 total — down from 86)
- **Fixed in this PR (20 warnings eliminated):**
  - `src/pages/Dashboard.tsx` (8 `react-hooks/rules-of-hooks` warnings) — moved early `if (!isAuthenticated)` redirect below all hooks and gated effects on `isAuthenticated`.
  - `src/hooks/useAuth.ts` (2 `react-hooks/rules-of-hooks` warnings) — removed `useSafeNavigation` `try/catch` wrapper and called `useNavigate()` unconditionally.
  - `e2e/**/*.ts` (10 false-positive `react-hooks/rules-of-hooks` warnings from Playwright's fixture `use()` callback) — disabled `react-hooks/rules-of-hooks` for `e2e/**/*.ts` in `eslint.config.js`.
- **Remaining Low-Priority Cleanup Warnings (66 total):**
  - 2 `react-hooks/rules-of-hooks` false positives on Playwright selftest fixtures under `scripts/local-stack/quiz-lifecycle/tests/`.
  - Unused `eslint-disable` comments in `src/hooks/useSkillCourses.ts`, `src/pages/AdminCourses.tsx`, `src/pages/AdminUsers.tsx`, `src/pages/CourseDetail.tsx`, `src/pages/CourseList.tsx`, `src/test/__tests__/zodFormsRuntime.test.tsx`.
  - `react-refresh/only-export-components` warnings in `src/pages/CanvasGradingInterface.tsx`, `src/pages/CourseGradebook.tsx`, `src/pages/Resources.tsx`, `src/test/utils/test-utils.tsx`, etc. (dev HMR only, no runtime impact).

---

## 5. Full Review of Items Needing a Fix (Prioritized Backlog)

### P0 & P1 — Completed in This PR
- [x] Fix `no-control-regex` ESLint blocker in `src/utils/csv.ts` (unblocks CI/CD Pipeline).
- [x] Fix Firefox `Navigator LockManager` unhandled `pageerror` in `src/integrations/supabase/client.ts`.
- [x] Fix Career Pathway fresh-user **Start over** empty-write `PATCH` in `src/pages/CareerPathway.tsx`.
- [x] Fix `/assistant-interface` -> `/assistants` route parity in `src/App.tsx`.
- [x] Fix `react-hooks/rules-of-hooks` violations in `src/pages/Dashboard.tsx` and `src/hooks/useAuth.ts`.
- [x] Disable false-positive `react-hooks/rules-of-hooks` on Playwright fixtures in `eslint.config.js`.
- [x] Centralize E2E Supabase config in `e2e/helpers/supabase-env.ts`, remove hardcoded prod URLs & user/submission UUIDs, and migrate all E2E specs/helpers (`global-setup.ts`, `seed-check.ts`, `visibility-helpers.ts`, `signIn.ts`, `student-insights-instructor.spec.ts`, etc.).

### Remaining Optional Local-Seed / Cleanup Items
- [ ] **Add optional local-only content seed (`scripts/local-stack/seed-full-e2e.sql`)** for `bls_wages`, `page_visibility`, `storage.objects` policies, `profiles` names, `blog_posts`, `calendar_events`, and `code_challenges` (without touching blob-pinned `local-preseed.sql`) so the entire 760+ E2E suite can go green locally without hosted DB credentials.
- [ ] **Remove unused `eslint-disable` directives** across the 6 files flagged as fixable warnings.

### P2 — Live Supabase / Production Items (Require Owner Review & `db-migrate.yml`)
- [ ] **Repair or drop broken `public.quiz_analytics` view** (self-referencing `42P17` recursion in live catalog) via `db-migrate.yml`.
- [ ] **Verify December 14 AI Game Lab migrations (`20261214072115_*`, `20261214073132_*`) are applied on live Supabase** and present in `supabase_migrations.schema_migrations`.
- [ ] **Audit `resources.created_by` hardcoded default UUID** on live schema.
- [ ] **Check Security Scanning workflow failures** on recent pushes to `main` (e.g., run `49284775863`).

---

## 6. Quick Reference: Running Browser Tests Locally (Isolated Stack)

```bash
# 1. Start isolated local Supabase stack (outside repo, owned by current user)
mkdir -p ~/.cache/ic-e2e && rm -rf ~/.cache/ic-e2e/stack
scripts/local-stack/workdir.sh ~/.cache/ic-e2e/stack
npx --no-install supabase start --workdir ~/.cache/ic-e2e/stack -x studio,imgproxy,logflare,vector,supavisor

# 2. Export loopback endpoints and bootstrap + migrate + seed
# (See .github/workflows/e2e.yml steps 6–9 for exact env exports)
scripts/local-stack/bootstrap.sh "$SUPABASE_DB_URL"
for f in supabase/migrations/202611*.sql supabase/migrations/202612*.sql; do
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f scripts/local-db/local-preseed.sql
scripts/local-stack/seed-auth.sh
scripts/e2e/seed.sh

# 3. Serve local Edge Functions & production preview build
npx --no-install supabase functions serve --workdir ~/.cache/ic-e2e/stack &
npm run build
npx --no-install vite preview --host 127.0.0.1 --port 8080 --strictPort &

# 4. Run Playwright tests (example: Firefox + fixed specs)
npx --no-install playwright test --project=firefox
npx --no-install playwright test --project=chromium-member e2e/courses/ai-game-lab.spec.ts

# 5. Clean up
npx --no-install supabase stop --workdir ~/.cache/ic-e2e/stack --no-backup
```
