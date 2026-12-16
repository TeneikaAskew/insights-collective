<!-- ABOUTME: Ordered main-project steps for the two prepared database changes, the private notes import and the exact-ID course activation. -->
<!-- ABOUTME: Nothing here has been applied from the draft; each step lists its check, its stop condition and its rollback. -->
# Main-project release runbook (Google AI Essentials integration)

Scope: the six imported courses, their six sections and 37 lessons, the existing Game Lab instructor assignment and the reviewed application changes. Existing production backend only. A draft cannot change the database schema, so steps 2–3 run from the main project. No step deletes learner data, changes a quiz permission or publishes a course parent.

## 0. Gates (all must hold before step 6)

| Gate | State on 2026-12-16 |
|---|---|
| G1 Readiness enforcement applied and verified live | Not applied; in draft PR #219, reviewed in `pr219-review.md` |
| G2 Instructor-notes schema applied and role-verified live | Not applied; in draft PR #219, needs the table-privilege revoke (`pr219-review.md` F-A) |
| G3 Full suite green in real Git/CI with full history | Open: `main` passes the three sandbox-bound files in CI, but this draft's tree has not run there (see `pr219-review.md`) |
| G4 Independent retest by Dottie on the exact commit and preview | Not done |
| G5 Release artifact privacy scan | Passed on the draft build; repeat on the release build |
| G6 Historical private copies: owner decision recorded | Open (see `round6-current-state.md`) |

## 1. Preflight (read-only)

Run `docs/lms/proposals/main-project-preflight.sql` against the live database. Recorded on 2026-12-16 from this draft with read-only queries:
- New objects absent; `has_role(uuid, app_role)`, `has_admin_access(uuid)`, `is_course_instructor(uuid, uuid)` and `auth.role()` exist with the signatures the proposals call.
- Triggers on `courses`/`enrollments` do not collide with the two new names.
- Twelve published courses: the six imported ones are the only ones without a published lesson in a published section, and each has 0 enrollments. The other six (including Game Lab, 2 enrollments) are deliverable and have an owner or roster instructor, so enrollment keeps working for them.
- Latest ledger version `20261214073132`.

Stop if any published course other than the six imported ones is listed as not deliverable: the enrollment rule would hold new enrollments into it.

## 2. Course readiness enforcement

1. Copy `docs/lms/proposals/course-readiness-enforcement.sql` unchanged to `supabase/migrations/<new 14-digit version>_course_readiness_enforcement.sql` on a main-project branch. The version must be later than the latest ledger version and unused (`npm run check:migrations`).
2. Dispatch `db-migrate.yml` on that branch: `migration: <filename>`, `confirm: apply`, `verify_table: enrollments`.
3. Verify live, not from the green check:
   ```sql
   select count(*) from supabase_migrations.schema_migrations where version = '<version>';            -- 1
   select tgname from pg_trigger where tgname in ('enforce_course_publication_readiness','enforce_enrollment_readiness'); -- 2 rows
   select has_function_privilege('anon', 'public.course_has_deliverable_lesson(uuid)', 'execute');     -- false
   select has_function_privilege('anon', 'public.catalog_ready_course_ids(uuid[])', 'execute');        -- true
   ```
   Re-run preflight query 5: counts identical to before.
4. Real-role checks with designated QA accounts and the private fixture only: an ordinary QA learner's enrollment into the unpublished fixture is refused; the same learner's existing Game Lab enrollment still reads and saves; admin publish of the empty fixture is refused; unpublish and edits of a published course are not blocked.

Rollback: the commented block at the end of the file, in that order. It removes the two triggers and five functions and touches no row.

Review changes made in this round: helper functions are revoked from `anon` and `authenticated` as well as `PUBLIC` (this project's default privileges grant them directly); the enrollment rule lets an existing enrollment be saved again, checks the instructor roster, and exempts the service role; the earlier "set six parents to Draft" block was removed because the owner published them intentionally.

## 3. Instructor notes

1. Copy `docs/lms/proposals/lesson-instructor-notes.sql` to `supabase/migrations/<next version>_lesson_instructor_notes.sql`; dispatch `db-migrate.yml` with `verify_table: lesson_instructor_notes`.
2. Verify: ledger row; `relrowsecurity = true`; one SELECT policy; `has_table_privilege('anon', 'public.lesson_instructor_notes', 'select') = false`; `has_table_privilege('authenticated', ..., 'insert') = false`; both RPCs not executable by `anon`.
3. Regenerate the managed database types through the platform, and refresh `src/test/fixtures/db-functions.json` (`node scripts/audit/refresh-db-functions.mjs`) so the CI function check matches the live database; then apply `proposals/catalog-readiness-aggregate.patch`.
4. Role matrix on the private fixture (see `instructor-notes-main-project-handoff.md`): admin and roster instructor read/save; unrelated instructor, learner and anonymous denied on RPC and table; two simultaneous saves give exactly one winner and one conflict.
5. Import the 42 prepared notes: dry run, then `--apply`, with `scripts/qa/import-instructor-notes.mjs`. It requires revision 0 and stops rather than overwrite.

Rollback: `lesson-instructor-notes-rollback.sql` removes access and keeps every stored note.

## 4. Regression in real Git/CI

Push the reviewed tree to the repository and let `test.yml`, `pr-checks.yml`, `security.yml` and `e2e.yml` run on a branch targeting `main`. The 18 failures seen in this sandbox are 17 secret-scan tests that need `git init` (refused here) and one history check each for commits `882e76d` and `a283f1c3` (absent from this copy). They must pass there; a match with the sandbox baseline is not a pass.

## 5. Independent retest

`docs/lms/dottie-retest-checklist.md`, against the exact commit and preview recorded in `round6-current-state.md`. Findings come back before step 6.

## 6. Controlled activation (owner-approved, exact IDs, one course at a time)

Only after G1–G6. The parents are already Published and stay untouched. Learners see a lesson only when its section is published, so each course publishes its lessons first and its section last; until the last statement nothing changes for learners.

| Course | Course ID | Section ID | Lessons |
|---|---|---|---|
| Understanding AI & Machine Learning | `a1e55000-0000-4000-8000-0000000000c1` | `a1e55000-0000-4000-8000-00000000c1a1` | 6 (`…c101`–`…c106`) |
| Prompt Engineering with Gemini & AI Studio | `…0000000000c2` | `…00000000c2a1` | 7 (`…c201`–`…c207`) |
| Responsible AI: Bias, Trust & Human Judgment | `…0000000000c3` | `…00000000c3a1` | 4 (`…c301`–`…c304`) |
| Build Your First AI Product | `…0000000000c4` | `…00000000c4a1` | 7 (`…c401`–`…c407`) |
| AI, Automation & Intelligent Workflows | `…0000000000c5` | `…00000000c5a1` | 7 (`…c501`–`…c507`) |
| HBCU Horizons: Build a College Discovery App | `…0000000000b2` | `…00000000b2a1` | 6 (`…b201`–`…b206`) |

Normal path: Course Builder as an admin — publish each lesson, read the list back, then publish the section. Atomic alternative, one transaction per course (shown for Course 1; substitute the IDs and the lesson count):

```sql
BEGIN;
DO $$
DECLARE n int;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = 'a1e55000-0000-4000-8000-0000000000c1' AND published) THEN RAISE EXCEPTION 'parent is not published'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.course_instructors WHERE course_id = 'a1e55000-0000-4000-8000-0000000000c1') THEN RAISE EXCEPTION 'no instructor'; END IF;
  UPDATE public.content_items SET published = true
   WHERE course_id = 'a1e55000-0000-4000-8000-0000000000c1' AND module_id = 'a1e55000-0000-4000-8000-00000000c1a1' AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 6 THEN RAISE EXCEPTION 'expected 6 lessons, changed %', n; END IF;
  UPDATE public.modules SET published = true
   WHERE id = 'a1e55000-0000-4000-8000-00000000c1a1' AND course_id = 'a1e55000-0000-4000-8000-0000000000c1' AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'expected 1 section, changed %', n; END IF;
END $$;
COMMIT;
```

After each course, immediately as the ordinary QA learner at 1280 px and 390 px: catalog lists it, enrollment succeeds, every lesson opens, the reflection and checkpoint save and read back, quiz answers stay denied, no staff notes appear in any response. Course 4's bonus link to HBCU opens only once HBCU is active. On any failure, stop and roll that course back before continuing:

```sql
BEGIN;
UPDATE public.modules SET published = false WHERE id = '<section id>' AND course_id = '<course id>';
UPDATE public.content_items SET published = false WHERE course_id = '<course id>' AND module_id = '<section id>';
COMMIT;
```

The rollback hides the course again and deletes nothing; any enrollment or progress a learner created in between is kept.

## 7. Application release

Release the reviewed tree as one squashed change through the normal main-project publish. Squashing keeps old links out of main's history; it does not revoke copies that were already hosted or shared.
