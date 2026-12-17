<!-- ABOUTME: Exact GitHub steps a person or tool with repository write access performs for the December release, in order, -->
<!-- ABOUTME: with the SHAs read live, the gate before each step and what the Lovable draft could and could not do itself. -->

# GitHub handoff (read live 2026-12-17 13:00 UTC)

## What the Lovable draft cannot do, and why

- No GitHub API connection is linked to this workspace (the connector list returns none), so the draft cannot comment on, rebase,
  approve or merge a pull request, dispatch `db-migrate.yml`, or read private CI logs. Public check results were read without sign-in.
- The one GitHub write the draft has is "create pull request", which pushes the draft branch with its whole history. The
  repository is public and that history holds removed staff-only files, so it is not used (`release-candidate-export.md`).
- Git inside the draft cannot fetch, merge, rebase or rewrite history, so a pull request head newer than `594026bc` is read
  file by file from GitHub, not as commits.

## State

| Item | Head | Base | Checks |
|---|---|---|---|
| main | `594026bc0fd95c2f761c84b394da5bc85978eefc` | | |
| #221 dependencies, React Router 7 | `505df0d8402513a51a44882cd279f68e8bd5e976` | main | all green, mergeable clean |
| #222 ledger-first runner (draft) | `692721c67eff6fbee718c0b48b6e72083923bc70` | main | green except Dependency Vulnerability Scan |
| #219 readiness and notes (draft) | `35b737de7ba43a6a47940a12d24183b5f0294d21` | main | green except Dependency Vulnerability Scan |

The one red check on #222 and #219 is the dependency scan of main's lockfiles. Neither pull request touches a dependency
file (#222: `db-migrate.yml`, `apply-atomic.sh`; #219: two migration files), so the fix is #221 on main, then a rebase.
No code change in either is needed for it.

## Order

1. Merge #221 at `505df0d8` through the protected process. Gate: checks green on that exact SHA (they are).
2. Update #222 onto the new main (GitHub "Update branch" or a rebase; no file overlaps #221). Gate: every check green on the
   new head, Dependency Vulnerability Scan included. Mark ready, review, merge.
3. Update #219 onto the new main (no file overlaps #221 or #222). Gate: same. Its two files must still hash to
   `ed2dcad0…f73a` (readiness) and `587f015d…6e68` (notes) under sha256; a different hash needs a new review. Merge.
4. Open the application release candidate as a draft pull request from the export (`release-candidate-export.md`), on a
   new branch cut from the main commit the export names as its base. If main has moved past that base, ask the draft for
   a new export against the new main; do not hand-resolve. The draft's dependency files equal #221's apart from a final
   newline in `package.json`, `package-lock.json` and `bun.lock` and one comment in `src/App.tsx`, so no version conflict
   is expected. Gate: `git write-tree` equals the manifest's tree hash before pushing.
5. CI on the release-candidate head: tests on Node 20 and 22, lint, build, CodeQL, secret detection, licence check,
   dependency scan, and the end-to-end workflow. Results from #221 are not results for this head.
6. Dispatch `db-migrate.yml` from main, one file per run, in this order, `confirm: apply`:
   `20261216050000_course_readiness_enforcement.sql`, then `20261216050100_lesson_instructor_notes.sql`
   (`verify_table: lesson_instructor_notes`). This writes to the live database and needs the owner's go-ahead at that moment.
7. Afterwards the draft reads the ledger and catalog back, refreshes `db-functions.json` and the generated types, runs the
   role tests and imports the 42 notes (`main-project-release-runbook.md`).

## Evidence prepared for step 6

- Live ledger read 2026-12-17: 249 rows, newest `20261214073132`; every one of the 249 versions carried by a file in main's
  `supabase/migrations/` is recorded and the ledger holds no version without a file, so #222's lower-version check would
  not refuse either December file. The notes table and the five new functions are absent.
- Both runners rehearsed byte for byte on a throwaway loopback PostgreSQL 16.16 with #219's two files
  (`ATOMIC_RUNNER=<path to apply-atomic.sh> scripts/release/rehearse-local.sh <folder>`): #222's (sha256 `558930e0…ed4e`) and
  main's (sha256 `b14196fb…39d0`), each 54 migration and 56 activation checks, 0 failures. The notes file ahead of the readiness
  file is refused with code 33 and writes nothing; a file that fails midway leaves neither its table nor a ledger row; the
  notes schema and its ledger row commit together. So the December files do not depend on #222: a single-file dispatch on
  main is already ledger-first, and #222 changes the batch path and 8-digit file names (finding F-E in `pr219-review.md`).
