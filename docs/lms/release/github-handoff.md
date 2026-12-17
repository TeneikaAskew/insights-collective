<!-- ABOUTME: Exact GitHub steps a person or tool with repository write access performs for the December release, in order, -->
<!-- ABOUTME: with the SHAs read live, the gate before each step and what the Lovable draft could and could not do itself. -->

# GitHub handoff

## What the Lovable draft cannot do, and why

- No GitHub API connection is linked to this workspace (the connector list returns none), so the draft cannot comment on, rebase,
  approve or merge a pull request, dispatch `db-migrate.yml`, or read private CI logs. Public check results were read without sign-in.
- The one GitHub write the draft has is "create pull request", which pushes the draft branch with its whole history. The
  repository is public and that history holds removed staff-only files, so it is not used (`release-candidate-export.md`).
- Git inside the draft cannot fetch, merge, rebase or rewrite history, so a pull request head the sandbox does not hold is read
  file by file from GitHub, not as commits.

## State (read live 2026-12-17 15:50 UTC)

| Item | Commit | Status |
|---|---|---|
| main | `ebaf581b8f407dee651bc943ef9ac9d08049bdbe` (tree `18a93585250ef70e8bcf9c53f0985254d07f140c`) | |
| #221 dependencies, React Router 7 | `9d703d5b` on main | merged |
| #222 ledger-first runner | `de1111ae` on main | merged |
| #219 readiness and notes | `ebaf581b` on main | merged (squash of head `5a771494605300e49bb14cfcbaa25d014837341e`) |

Merging the SQL files is not applying them. Live database at the same time: ledger 249 rows, newest `20261214073132`,
notes table and the new functions absent, 34 enrollments, no published course without an owner or instructor roster row.

The draft tree carries main's files for everything main changed since `594026bc` (11 files): the two migration files,
`db-migrate.yml`, `apply-atomic.sh`, the three dependency files and three router tests are byte-identical to main;
`src/App.tsx` differs only in one comment. The export patch against `ebaf581b` therefore reverts nothing on main.

## Order from here

1. Open the application release candidate as a draft pull request from the export (`release-candidate-export.md`), on a
   new branch cut from the main commit the export names as its base. If main has moved past that base, ask the draft for
   a new export against the new main; do not hand-resolve. Gate: `git write-tree` equals the manifest's tree hash before pushing.
2. CI on the release-candidate head: tests on Node 20 and 22, lint, build, CodeQL, secret detection, licence check,
   dependency scan, and the end-to-end workflow. Results from #219, #221 or #222 are not results for this head.
3. Dispatch `db-migrate.yml` from main, one file per run, in this order, `confirm: apply`:
   `20261216050000_course_readiness_enforcement.sql`, then `20261216050100_lesson_instructor_notes.sql`
   (`verify_table: lesson_instructor_notes`). This writes to the live database and needs the owner's go-ahead at that moment.
4. Afterwards the draft reads the ledger and catalog back, refreshes `db-functions.json` and the generated types, runs the
   role tests and imports the 42 notes (`main-project-release-runbook.md`).

## Evidence prepared for step 3

- Live ledger read 2026-12-17: 249 rows, newest `20261214073132`; every one of the 249 versions carried by a file in main's
  `supabase/migrations/` is recorded and the ledger holds no version without a file, so #222's lower-version check would
  not refuse either December file. The notes table and the five new functions are absent.
- Both runners rehearsed byte for byte on a throwaway loopback PostgreSQL 16.16 with #219's two files
  (`ATOMIC_RUNNER=<path to apply-atomic.sh> scripts/release/rehearse-local.sh <folder>`): #222's (sha256 `558930e0…ed4e`) and
  main's (sha256 `b14196fb…39d0`), each 54 migration and 56 activation checks, 0 failures. The notes file ahead of the readiness
  file is refused with code 33 and writes nothing; a file that fails midway leaves neither its table nor a ledger row; the
  notes schema and its ledger row commit together. So the December files do not depend on #222: a single-file dispatch on
  main is already ledger-first, and #222 changes the batch path and 8-digit file names (finding F-E in `pr219-review.md`).

## Evidence refreshed on main `ebaf581b`

- Readiness file on main: git blob `551a220e48e3e2e384723f3b9d4602d65e17b7dc`, sha256 `8b54aea2…0c81`. It differs from the
  earlier reviewed copy only in `course_has_instructor`, which now also counts a `course_assignments` row with role
  `instructor`. The live `course_assignments` table has a `role` column, so the function body resolves. The change only
  widens what counts as an instructor, so it refuses no course the earlier text accepted. Notes file unchanged
  (blob `c085250c…`, sha256 `587f015d…6e68`).
- Rehearsal with main's two files and main's runner (sha256 `558930e0…ed4e`) on a throwaway loopback PostgreSQL 16.16:
  56 migration and 56 activation checks, 0 failures; in the file-then-ledger order 51 and 56, 0 failures. Two checks are new:
  a legacy assignment counts with role `instructor` and not with another role.
