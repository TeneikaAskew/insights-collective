<!-- ABOUTME: Ordered main-project release gates after readiness installation on 2026-12-27. -->
<!-- ABOUTME: Notes installation, fixture writes, import, publication and rollback each require separate authorization. -->
# Main-project release runbook (Google AI Essentials integration)

Scope: the six imported courses, six sections and 37 lessons; the existing Game Lab instructor assignment and five Game Lab notes; the reviewed application. Use the existing main-project backend. Instructor notes are required and remain private, in their own protected table through the authorized read/save RPCs. No release step deletes learner work, changes quiz permissions or republishes a course parent.

**Current state, December 27:** readiness migration `20261216050000` is applied and verified in [PR #227](https://github.com/TeneikaAskew/insights-collective/pull/227). Instructor-notes migration `20261216050100` remains unapplied. The 42 notes remain a private prepared payload, not an import. This update performs no hosted SQL, migration, note import or production-record change.

Detailed expectations, role/conflict test cases, evidence sources and safeguards are in [instructor-notes-release-checks.md](instructor-notes-release-checks.md). Use that document with the SQL, not the historical migration comments as a production status report.

## 0. Order and gates

| Step | Gate | State on 2026-12-27 |
|---|---|---|
| 1a | Readiness installed and verified | Completed per #227: ledger once, both enabled triggers, restricted helpers, catalog RPC and unchanged snapshot |
| 1b | Notes-only preflight, separately approved installation and live postflight | HOLD; notes absent. Do not repeat 1a |
| 2 | December disposable-stack evidence, hosted real-role tests and exact-application CI/security | Outstanding. #223 is an open/conflicting draft at `39f77dbde14c53942dae11a5be389982d3ec9099`; main has no December dispatch option. #221 dependency remediation and #222 atomic runner are merged |
| 3 | Independent QA of exact application commit/preview | Outstanding; historical admin-only QA is not learner/notes sign-off |
| 4 | Private 42-note import/readback/privacy verification | Waits on 1b–3 and separate import approval |
| 5 | Approved complete application served; six sections/37 lessons still held | Fresh exact-build verification required. #227 proves catalog readiness only; #226 rail fix still requires served verification per #228 |
| 6 | Exact-ID activation, one course at a time | Not authorized by this runbook update; waits on 1–5 |
| 7 | Same-build learner tests and drift-aware rollback | Required immediately after each separately approved activation |

Stop on any failed or missing gate. Installing the notes schema/importing staff notes does not publish the held children. The six parent courses retain the owner's existing Published intent.

Reconcile release candidates with current main, including merged #219 (SQL), #221 (dependencies/Router 7), #222 (atomic apply), #224/#225 (Game Plan/navigation), #226/#228 (UI fixes/tracker), #227 (installed readiness) and #217 (CSV coverage). Do not restore older source or repeat obsolete statements that #219/#221 are awaiting merge or catalog RPC is uninstalled. Merged source does not prove any future app tree is served.

## 1. Database gates (main project only)

Source of truth: the existing committed `supabase/migrations/20261216050000_course_readiness_enforcement.sql` and `20261216050100_lesson_instructor_notes.sql`. The proposal copies are reference material, not additional migrations. Keep applied SQL history unchanged.

**Completed readiness evidence:** #227 records the manual workflow on main `a7fd570`, [run 52124631263](https://github.com/TeneikaAskew/insights-collective/actions/runs/52124631263). Ledger `20261216050000` existed once; publication/enrollment triggers existed; deliverability helper denied anon/authenticated; catalog allowed anon and returned only the six ready courses. Query-5 snapshot remained 34 enrollments, 12 published courses, 25 published sections, 64 published lessons, 7 roster rows. Its [signed-out served check](https://github.com/TeneikaAskew/insights-collective/pull/227#issuecomment-8123856153) returned RPC 200 and the six ready courses without page errors. These are attributed December 27 results, not a fresh database check by this update.

For the **remaining notes-only gate**:

1. Run read-only [main-project-preflight.sql](proposals/main-project-preflight.sql). Readiness objects and ledger row must exist; all notes objects/version must be absent. Follow the per-query expectations in the release checks. Capture a fresh snapshot and exact-ID activation readback. Investigate changes from the historical baseline without resetting records.
2. Record reviewed ref and migration SHA-256 identities; require `npm run check:migrations`, complete lower-version ledger comparison, reviewed transaction controls and qualifying December disposable evidence. Stop on any partial schema, duplicate/collision, missing lower version or unexpected later version.
3. Only after explicit owner approval for this single notes file may an operator dispatch the existing manual `db-migrate.yml` on the reviewed ref: migration `20261216050100_lesson_instructor_notes.sql`, confirm `apply`, verify_table `lesson_instructor_notes`. This is a future gate, not authorization to dispatch now. Use #222's ledger-first atomic runner; do not use ALL, RECONCILE, RECORD, blanket db push or hand-run DDL.
4. Verify live effects with read-only [instructor-notes-postflight.sql](proposals/instructor-notes-postflight.sql): notes ledger once; exact table/RLS/policy/trigger/FKs/index; restricted grants; all four notes function definitions/owners/search paths; zero notes before fixture QA. Compare unchanged fresh counts and readiness/hold invariants. A workflow success is insufficient.
5. Regenerate managed types through the supported workflow and refresh `src/test/fixtures/db-functions.json` from the actually installed schema. In the same reviewed change remove only the two currently pending app RPC names, `read_lesson_instructor_notes` and `save_lesson_instructor_notes`, from `RPCS_AWAITING_INSTALL`. #227 already installed/removed catalog readiness; do not repeat it or assume three pending names.

Absent schema disables note editing. There is no fallback to learner settings or device storage. Catalog's installed RPC remains the authoritative lesson-level readiness path; denied, failed or malformed answers hide courses.

**Rollback:** preserve readiness independently. A notes failure is not a reason to remove enrollment/publication protection. The notes [access-hold SQL](proposals/lesson-instructor-notes-rollback.sql) separately revokes authenticated read/save/table-read access while retaining all notes and ledger entries. See the release checks before any approved rollback/restoration. No destructive uninstall or cascade cleanup is supplied.

Seed ordering remains important after readiness installation: new parents start Draft, children are inserted, then the parent may publish when ready. Reruns preserve stored publication flags. Never manually rerun the earlier published-parent-first Game Lab migration `20261214072115` or reseed the existing Game Lab.

## 2. Permission tests and exact-tree CI

Execute the [authorization/concurrency matrix](instructor-notes-release-checks.md) on disposable synthetic data first. Resolve/review #223 against current main, retain loopback/no-secrets policy guards, obtain normal exact-head checks and a registered, guarded `lms-courses-december` dispatch (or reviewed equivalent), then retain migration hashes, schema/role witnesses, browser/gradebook results and teardown evidence. Do not dispatch a choice absent from main.

#223 currently covers a **sequential stale-revision** rejection, not simultaneous writers, every negative save/table mutation or guided checkpoint UI persistence. A November-only 60-pass run cannot qualify December SQL. Backend progression readback is not checkpoint UI acceptance.

After separately authorized notes installation, use real designated admin, canonical owner and roster-only instructor identities on the retained private fixture. Positive read/save/reload must pass. Unrelated instructor, ordinary learner, assignment-only/nonqualifying roster actor and anon must not read notes or save; check exact SQLSTATE/API result, direct-table grants/RLS, malformed/mismatched identities and access removal. Test two concurrent creates and two updates from one revision; one success, one 40001, no overwrite and preserved losing draft. Do not use service-role access as an end-user pass. Fixture writes require separate approval and cannot touch original 42-note targets or existing learner work.

Keep readiness regressions: held/unpublished new enrollment denied, empty publish denied, designated existing Game Lab QA flow retained, six ready catalog IDs returned through anon/learner, quiz answers denied. Preserve all other learners.

Require exact-application `test.yml`, `pr-checks.yml`, `security.yml` and manual `e2e.yml` evidence with full history and lockfile-consistent dependencies. #221 merged the dependency fixes; obtain current scan results instead of perpetuating the December 17 red-main claim. Sandbox baseline failures, source reviews, merged PR checks and mocked tests do not replace exact-application checks.

## 3. Independent QA

Use [dottie-retest-checklist.md](dottie-retest-checklist.md), the private fixture/QA record and [instructor-notes-main-project-handoff.md](instructor-notes-main-project-handoff.md). A roster-only identity must actually exist and be verified; do not silently upgrade a role for a passing test.

Record exact commit and preview, verify `/revision.json`, and repeat staff authorization, note persistence/concurrent revisions, tab draft retention, learner privacy and 390 CSS px checks independently. Historical admin desktop review of 37 lessons is not this sign-off. Keep the fixture until independent QA completes; cleanup needs its own exact-ID authorization. No new Dottie message/session is authorized or arranged by this update.

For any unpublished draft with private material in its history, continue to use the privacy-gated history-free export described in `release/release-candidate-export.md`; never push the draft history. Integrate the final exported application with current main and record the resulting tested tree. Historical CI on #219 or #221 alone is not the application's CI.

## 4. Private notes import

Only after 1b–3 pass and explicit import approval. Verify the private prepared file's full SHA-256:
`0e5d186c938882e940c50c51e51f6b5c4f5d5d6ace17388e57a7013e66205066`.
It contains 42 distinct exact lesson pairs across the six courses and Game Lab (6+7+4+7+7+6+5). Keep it in private Files, never Git, seeds, settings, bundles or public assets.

The following are future operator commands, not executed by this update:

```bash
bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json
bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json --apply
```

Verify the connected project privately first. The script reads .env configuration and the designated admin credentials only from process environment for sign-in. It validates the embedded source-master digest, exact IDs and five string fields; it does not compute the prepared-file digest itself, so the independent file checksum is mandatory.

First dry-run expects Pending=42, prior imports=0. Actual rerun behavior: revision 0 becomes pending; revision 1 with all five exact matching fields is skipped; any other existing state aborts before writes. Every pending save uses revision 0. The import is not atomic across all 42 rows. On an uncertain save, partial failure or 40001, stop, privately read back every target and reconcile without deleting/replacing staff edits. Matching revision-1 contents is the skip criterion, not proof of import provenance.

Read back all five fields for exactly 42 authorized target pairs/revisions; do not rely on a whole-table count that includes QA notes. Repeat real negative-role and learner-response checks, then `node scripts/qa/scan-release-artifacts.mjs dist --notes=<private prepared file>`. Record only redacted evidence. Compare unchanged lesson/module/course/enrollment/progression state, including Game Lab. Importing notes does not activate lessons.

## 5. Serve the approved release (students still held)

1. Serve the exact reviewed/tested current-main integration through the normal release process, preserving the privacy-gated history-free handling where applicable.
2. Verify the six sections and 37 lessons remain unpublished; Game Lab is unchanged.
3. Build and verify the exact artifact/commit, read-only against the served site:

   ```bash
   npm run build
   node scripts/release/verify-served-frontend.mjs https://insightscollective.org --compare-dir dist --expect-commit <approved-40-character-commit>
   node scripts/qa/scan-release-artifacts.mjs dist --notes=<private-prepared-file>
   ```

   Require `SERVED RELEASE VERIFIED` and the exact `revision.json` identity. #227's catalog smoke pass alone does not establish this gate.
4. Repeat held-state learner and unrelated-instructor checks at 1280 px and exactly 390 CSS px using `learner-release-check.py --expect held --expect-commit <approved-commit>` with private designated credentials. Six held courses stay out of catalog; their children are unreadable; enrollment unavailable; Game Lab still plays. Verify #226 rail/navigation behavior in the served build and the current notes UI/response privacy.

Any failure stops activation. A frontend rollback uses the previous approved build and must leave all notes and learner data in place; separately use the notes access hold if exposure is suspected. Do not roll back readiness as a shortcut.

## 6. Exact-ID activation (one course at a time)

Files: `docs/lms/release/activation/NN-<course>-activate.sql` and `-rollback.sql`, generated from `docs/lms/release/activation-manifest.json` by `scripts/release/emit-course-activation-sql.mjs` (`--check` proves the committed files match the manifest). Order: Course 1, 2, 3, 5, HBCU Horizons, Course 4 (its bonus link opens HBCU). Game Lab is not in the manifest and the generator refuses its ids.

No public file names the approved owner. The manifest holds only a salted commitment; the owner's profile id and the salt are in the private approval record (private Files, never in the repository or the app). For each course, the release operator runs

`node scripts/release/prepare-course-activation.mjs prepare --approval <private approval record> --course <key> --out <private folder>`

which checks the record against this exact manifest and writes `NN-<course>-activate.run.sql` outside the repository: one transaction that sets the identity for that transaction only and then runs the unchanged public statement. Run that file, not the public one. The public file on its own is refused, as is a missing, malformed or different identity, a wrong salt, or a record issued for another manifest; no message prints the identity, and the audit row records the commitment only. The approval record and the output folder must be on the operator's own disk in a folder only the operator can open (mode 0700; the command creates a missing one that way and refuses an existing one that is wider, a symbolic link anywhere on the path, a record other accounts can open, or a path that resolves into the repository). Every file it writes is owner-only (0600) and replaces the previous one in a single step. Delete the runnable files after the release.

| Order | Course | Course ID | Section ID | Lessons |
|---|---|---|---|---|
| 1 | Understanding AI & Machine Learning | `a1e55000-0000-4000-8000-0000000000c1` | `…00000000c1a1` | 6 |
| 2 | Prompt Engineering with Gemini & AI Studio | `…0000000000c2` | `…00000000c2a1` | 7 |
| 3 | Responsible AI: Bias, Trust & Human Judgment | `…0000000000c3` | `…00000000c3a1` | 4 |
| 4 | AI, Automation & Intelligent Workflows | `…0000000000c5` | `…00000000c5a1` | 7 |
| 5 | HBCU Horizons: Build a College Discovery App | `…0000000000b2` | `…00000000b2a1` | 6 |
| 6 | Build Your First AI Product | `…0000000000c4` | `…00000000c4a1` | 7 |

Each activation file is one statement inside the prepared transaction, so it is atomic wherever it is run. It:

- refuses to run until `v_served_release` (the 40-character commit verified in step 5) and `v_independent_qa` (the step 3 sign-off reference) are filled in, and until readiness enforcement is live;
- refuses, before any lock, an owner identity that was not supplied or does not match the approval commitment;
- locks the course's rows, then requires the stored pre-state: parent published and owned by the supplied approved owner, who is also on its roster as instructor, exactly one unpublished section with the stored title, no lesson outside the allowlist, and every allowlisted lesson unpublished with the recorded position, title, content checksum and last-written timestamp; no enrollment yet;
- publishes only the allowlisted lesson ids, then the section, and checks the counts;
- writes one audit snapshot (`audit_logs`, action `gai_course_activation`) holding each row's state before and after.

If a lesson is edited after the manifest was captured, activation is refused. Re-run `scripts/release/activation-manifest-readback.sql` (read-only), update the manifest, re-emit, and have the changed content reviewed before trying again.

## 7. Same-build learner tests and rollback

Immediately after each course, on the served site verified in step 5, as the ordinary QA learner at 1280 px and 390 px (`learner-release-check.py --expect released` covers the commit, the role, the catalog and the direct link once all six are active; the rest is by hand): the catalog lists it, enrollment succeeds, every lesson opens, the reflection and checkpoint save and read back after reload, quiz answers stay refused, no staff notes appear in any response. Unrelated instructor: no builder access. Course 4's bonus link opens HBCU. Game Lab unchanged. Any failure: stop, roll that course back, do not continue to the next one.

Rollback file, per course:

- `strict` (default) reads the audit snapshot and compares every row with what the activation left. If nothing was written since, it restores exactly the recorded flags (section first). If any lesson or the section was written to in between, it stops and changes nothing, so a legitimate edit is never overridden.
- `hide_section_only` is the emergency hold for that case: it sets only the section back to unpublished, which hides every lesson from learners, leaves the lesson rows as they are and records which rows had drifted. Review those edits before any further change.
- Neither mode deletes anything or touches the course parent, enrollments or progress; the counts kept are written to the rollback's audit row. A learner who enrolled in between keeps the enrollment and sees "not available".

Rehearsal evidence: `scripts/release/rehearse-activation.sh` runs every generated file and the refusal, drift and seed-order cases on a disposable loopback PostgreSQL (75 checks, all passing on 2026-12-18, with a made-up owner identity). It proves the SQL's behavior, not the hosted project's permissions.
