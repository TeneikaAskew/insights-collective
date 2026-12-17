<!-- ABOUTME: Review of GitHub PR #219 (two additive database changes) against the live schema, read-only. -->
<!-- ABOUTME: Lists findings by severity, what CI on the PR does and does not prove, and the order of the remaining steps. -->
# PR #219 review — course readiness and instructor notes (2026-12-16)

Reviewed: PR #219, head `3ee82f0fa0a1673af4e476ccffcdb44d79567b3d` on `fix/google-ai-course-release-gates-20261216`, base `main` at `594026bc0fd95c2f761c84b394da5bc85978eefc`. Draft, open, two added files, 217 lines, nothing else. Read through the public GitHub API and read-only queries on the live database. Nothing was applied, deployed or written from this draft.

## Identity

| PR file | Compared with | Result |
|---|---|---|
| `20261216050000_course_readiness_enforcement.sql` | `docs/lms/proposals/course-readiness-enforcement.sql` at `846f9fa5` | Identical except the missing final newline |
| `20261216050100_lesson_instructor_notes.sql` | `docs/lms/proposals/lesson-instructor-notes.sql` at `846f9fa5` | Identical |

Versions `20261216050000` and `20261216050100` are later than the live ledger's latest (`20261214073132`) and unused in `supabase/migrations/`. `db-migrate.yml` inserts the ledger row first inside `psql --single-transaction`, so the notes file's own `BEGIN … COMMIT` commits schema and ledger together.

## Findings

### F-A (fix before applying) — notes table keeps the default privileges for `anon` and `authenticated`
Live `pg_default_acl` for `postgres` in `public` grants `arwdDxt` on every new table to `anon` and `authenticated`. The notes file creates the table and then only *adds* `GRANT SELECT … TO authenticated`; it never removes the defaults. After applying as written:
- `has_table_privilege('anon', 'public.lesson_instructor_notes', 'select')` is **true** and `has_table_privilege('authenticated', …, 'insert')` is **true**, so the runbook's own step 3.2 check fails.
- Row-level security still denies every row read and write outside the one staff SELECT policy, so no note is readable or writable by a learner through the API. The gap is least privilege: TRUNCATE is not covered by row-level security, and any later permissive policy would immediately take effect for `anon`.

Required change, directly after `CREATE TABLE` and before the `GRANT SELECT` (already made in the draft's proposal, with a test):
```sql
REVOKE ALL ON public.lesson_instructor_notes FROM PUBLIC, anon, authenticated;
```

### F-B (after applying, before CI is trusted again) — committed function list
`src/test/mocks/supabase.ts` rejects any `supabase.rpc` name missing from `src/test/fixtures/db-functions.json`, and CI runs `node scripts/audit/refresh-db-functions.mjs --check` against the live database. Once either file is applied the live function list changes, so that check fails on `main` until the fixture is refreshed and committed. Do that in the same PR as soon as the workflow has run, before merging the application.

### F-C (low) — stale header in the readiness file
Lines 1–4 still say "PROPOSED (not applied)" and "Not a migration file". Reword when the file is next touched; it changes no behavior.

### F-D (low) — roster role not filtered in `course_has_instructor`
The publication rule accepts any roster row, while the enrollment and notes rules require `role = 'instructor'`. All seven live roster rows are `instructor`, so there is no present difference. Optional: add `AND ci.role = 'instructor'` for consistency.

### Checked and found sound
- Signatures called exist live: `has_role(uuid, app_role)`, `has_admin_access(uuid)`, `is_course_instructor(uuid, uuid)`; columns `courses.published/instructor_id`, `modules.course_id/published`, `content_items.id/course_id/module_id/published`, `course_instructors.course_id/user_id/role`.
- Enrollment rule cannot be sidestepped by editing a row: `enrollments` has an INSERT policy (`auth.uid() = user_id`) and two SELECT policies, no UPDATE or DELETE policy.
- Enrolled learners are exempt before any rejection (unique `(user_id, course_id)`), so the 34 existing enrollments and re-saves are unaffected.
- Course visibility in the app never depends on `courses.status`, so a trigger on `published` alone covers publication.
- Every SECURITY DEFINER function pins `search_path`; trigger and helper functions are revoked from `PUBLIC`, `anon` and `authenticated`; only `catalog_ready_course_ids` (ids only) is callable by browser roles.
- Notes writes go only through the guarded writer: authorization first, exactly five text fields, 20,000-character cap, revision compare-and-swap with one winner, identity immutable, lesson tied to its course.
- No policy on an existing table is created, altered or dropped; no existing row is written.

### Known limits (not defects)
- Unpublishing the last lesson of an already published course is not blocked; the course then stops accepting new enrollments and leaves the catalog through the app-side readiness filter.
- A direct database session without a signed-in user (SQL editor) is treated like a learner by the enrollment rule; use the service role for server jobs.
- Deleting a lesson or course deletes its notes (`ON DELETE CASCADE`); export before any such deletion.

## What CI on PR #219 proves
At review time: Secret Detection passed; Dependency Vulnerability Scan failed; CodeQL, Lint, License and Validate were still running. The Dependency scan also fails on `main` at `594026bc`, so it is pre-existing and not caused by this PR, but it is a real open security item and is not waived here.

`main` at `594026bc` passes Test (Node 20 and 22) and contains `trufflehogExceptions`, `gbJobHolds` and `checkLearnerAuthGate`, the three files behind the 18 sandbox failures. That shows those tests pass in real CI on `main`. It does **not** cover the application changes in this draft: PR #219 carries only the two SQL files, and this draft is 26 commits ahead of its merge base (`bdf049b8`) with `main` one commit ahead. Gate G3 stays open until the draft's tree runs in CI on a branch targeting `main`.

## Prepared, not wired: lesson-level catalog readiness
`docs/lms/archive/catalog-readiness-aggregate-OLD.patch` (since applied to the application in this draft) makes the public catalog use `catalog_ready_course_ids` (a published lesson in a published section) and fail closed on any error other than "function absent", where it keeps the current published-section check. It is held back because the repository's test harness refuses calls to functions that are not in the live database. Apply it after the readiness file is live and the function fixture is refreshed.

## Order of the remaining steps
1. Add the F-A line to PR #219; let CI finish; resolve or explicitly accept the Dependency scan with the owner.
2. Dispatch `db-migrate.yml` on the PR branch for the readiness file, verify live (runbook 2.3–2.4).
3. Dispatch for the notes file, verify live (runbook 3.2), including the two `has_table_privilege` checks being false.
4. Refresh and commit `db-functions.json` (F-B); regenerate database types.
5. From this draft: role matrix on the private fixture, then import the 42 notes with `scripts/qa/import-instructor-notes.mjs` (dry run, then `--apply`).
6. Apply the catalog patch; run the draft's tree in CI against `main`.
7. Dottie's retest on the exact commit and preview; only then the exact-ID activation and the application release.

## Update after the PR was patched (head `65f5b737b06fe5ab68621cdf066e204e7fc646e8`)

Read again through the public GitHub API; still two added files, still draft, nothing applied.
- F-A is closed in the PR: the notes file now runs `REVOKE ALL ON TABLE public.lesson_instructor_notes FROM PUBLIC, anon, authenticated` before the single `GRANT SELECT … TO authenticated`, and resets EXECUTE on all four functions for `PUBLIC, anon, authenticated` before granting the three callable ones to `authenticated, service_role`. `validate_lesson_instructor_notes()` gets no grant. The read policy's helper stays executable by `authenticated`, which the policy needs.
- Readiness: `course_has_deliverable_lesson` now requires `m.course_id = p_course_id AND ci.course_id = p_course_id`, so a lesson filed under another course's section never counts.
- The draft's reference copies in `docs/lms/proposals/` were replaced with the PR's bytes (no second migration file was added), and the static checks were updated to the patched wording.
- F-B still applies after the workflow runs (function fixture refresh).
- Checks on that head when read: Lint, Secret Detection and License passed; Dependency Vulnerability Scan failed (`release/dependency-advisories.md`); Test (Node 20/22), Validate and CodeQL were still running.

## Addendum, 2026-12-16 23:30 UTC — scope change and PR head

- Owner scope change: instructor notes are removed from the release. Findings F-A and the notes rows of the tables above no longer gate anything; the notes file must not be applied.
- PR #219 as read through the public API at 23:30 UTC: head `f54f780ddfc780930bac193b7b736506be83ba5f`, two files. Commit `46eb4e7b` (23:21) removed `20261216050100_lesson_instructor_notes.sql`; commit `f54f780d` (23:25) restored it "per updated owner preference". The branch therefore does not match the stated one-file scope and needs to be narrowed again.
- The readiness file at that head is byte-identical to `docs/lms/proposals/course-readiness-enforcement.sql` and already defines `catalog_ready_course_ids`, which the application now calls.
- Checks on `f54f780d`: CodeQL, Lint, Secret Detection, License Compliance passed; Dependency Vulnerability Scan failed (as on `main`); Test (Node 20/22) and Validate Pull Request were still running.

## Addendum, 2026-12-17 00:10 UTC — instructor notes confirmed in scope

- The owner confirmed instructor notes are wanted. The 23:30 addendum's "scope change" no longer applies; PR #219 at `f54f780ddfc780930bac193b7b736506be83ba5f` (two files) is the intended state.
- Both files at that head are byte-identical to `docs/lms/proposals/course-readiness-enforcement.sql` and `docs/lms/proposals/lesson-instructor-notes.sql`. Finding F-A is closed in it: `REVOKE ALL ON TABLE … FROM PUBLIC, anon, authenticated` precedes the single `GRANT SELECT … TO authenticated`, and each function's EXECUTE is revoked from PUBLIC, anon and authenticated before the explicit grants.
- Checks on `f54f780d`: Build, Test (Node 20 and 22), Lint, Validate Pull Request, CodeQL, Secret Detection and License Compliance passed; Dependency Vulnerability Scan failed, as on `main` (the patches are in this draft, `release/dependency-advisories.md`).

## Addendum, 2026-12-17 00:25 UTC — head `35b737de7ba43a6a47940a12d24183b5f0294d21`

- The PR moved again after `f54f780d`: commit `35b737de` (00:12 UTC, "Require active instructor roster role for course readiness") changes only `course_has_instructor`, which now counts a roster row only when `role = 'instructor'`. This closes F-D. A primary owner still satisfies the rule alone.
- Still two files, still draft, nothing applied: live ledger is `20261214073132`, `lesson_instructor_notes` and the three new functions are absent.
- Live effect checked by read: all 12 published courses have a primary owner, and the seven with a roster row hold `instructor` rows, so no published course would be refused by the stricter rule.
- The notes file at this head is byte-identical to `docs/lms/proposals/lesson-instructor-notes.sql`; the readiness reference copy was replaced with this head's bytes and a static check added for the role filter.
- Checks on `35b737de` when read: CodeQL, Lint, Secret Detection, License Compliance and Test (Node 22) passed; Dependency Vulnerability Scan failed, as on `main`; Test (Node 20) and Validate Pull Request were still running.

## Addendum 2026-12-17: local rehearsal of head `35b737de`

`nix shell nixpkgs#postgresql_16 -c bash scripts/release/rehearse-local.sh <folder with the PR's two files>` on PostgreSQL 16.16,
loopback only: 49 migration and permission checks and 56 activation/rollback checks, 0 failures. Both files equal the reference
copies. Covered: apply order and ledger rows, existing course/enrollment/progress rows unchanged, table and function privileges
for `anon` and `authenticated` with the hosted default privileges in place, refusals for signed-out, learner, unrelated
instructor and a non-instructor roster member, cross-course pairing, revision conflicts including four simultaneous saves
(one winner), direct writes refused for staff, payload limits, and the reversible rollback keeping stored notes.

- **F-E (low, correction to an earlier note here):** `db-migrate.yml` runs the file first and the ledger insert second inside
  `psql --single-transaction`. The notes file has its own `BEGIN`/`COMMIT`, so its `COMMIT` ends that transaction and the ledger
  row is written just after the schema change, not atomically with it. If the insert failed, the schema would be live without
  its ledger row. The workflow checks beforehand that the version is unused, so this is unlikely; removing `BEGIN;`/`COMMIT;`
  from the notes file closes it. The readiness file is not affected.
- The rehearsal uses a stand-in schema. It does not replace the real-role checks on the hosted project after the real apply.

## Addendum 2026-12-17 13:00 UTC: heads rechecked, #222 runner rehearsed

- #219 is still at `35b737de`, #222 at `692721c6`, #221 at `505df0d8`, all open on base `594026bc`. #219's two files still equal
  the reference copies byte for byte.
- **F-E is narrower than first written and needs no edit to the notes file.** It described the `ALL` batch path of
  `db-migrate.yml` on main (file first, ledger second). A single-file dispatch, which is how the two December files are
  applied, already goes through `apply-atomic.sh` on main: ledger row first inside the single transaction, so the notes
  file's own `COMMIT` commits schema and ledger row together. #222 makes the batch path use the same runner and extends
  the version-order check to 8-digit file names. Both runners (main's and #222's) were rehearsed with the two files: see
  `release/github-handoff.md`.
- The live ledger holds exactly the 249 versions main's migration files carry, so the order check passes for both files.

## Addendum 2026-12-17 15:50 UTC: merged to main as `ebaf581b`

- #219 was squash-merged (head `5a771494`). The readiness file on main is blob `551a220e`; against the copy reviewed at
  `35b737de` it adds one clause to `course_has_instructor`: a `course_assignments` row with role `instructor` also counts.
  No grant, trigger or other function changed. The notes file is byte-identical to the reviewed copy.
- The reference copy in `docs/lms/proposals/` now holds main's bytes, and a test keeps both reference copies equal to the
  files in `supabase/migrations/`.
- Not applied: the live ledger still ends at `20261214073132`.
