<!-- ABOUTME: Expected read-only results, unexecuted real-role tests and remaining instructor-notes release gates. -->
<!-- ABOUTME: Reconciles the 2026-12-27 installed readiness state with the unapplied notes migration. -->
# Instructor-notes release checks — 2026-12-27

This document authorizes no database operation. The SQL files contain only catalog/data reads inside read-only transactions ending in ROLLBACK. No migration, role mutation, save RPC, note import, publication or learner-record change was run for this update. Hosted results below are attributed historical evidence; freshly executing these checks and the later tests remains a release gate.

## Evidence and current state

Reviewed repository baseline: main `4fabf532cf24eeaa3355000e3efb8c3fa3dff590`. Recheck the ref before release; do not treat this documentation as a current production query result.

| Source | Established fact | Consequence |
|---|---|---|
| [PR #219](https://github.com/TeneikaAskew/insights-collective/pull/219), merged December 17 | Both December SQL files are committed | Use existing migration `20261216050100_lesson_instructor_notes.sql`; do not author/copy another version |
| [PR #221](https://github.com/TeneikaAskew/insights-collective/pull/221), merged December 17 | Dependency remediation/React Router 7 landed | Old claims that remediation still awaits merge are stale; require fresh exact-tree security/CI results |
| [PR #222](https://github.com/TeneikaAskew/insights-collective/pull/222), merged December 17 | Single and batch apply use the ledger-first atomic runner | Notes' BEGIN/COMMIT wrapper and ledger insert must commit together; never bypass the runner |
| [PR #223](https://github.com/TeneikaAskew/insights-collective/pull/223), head `39f77dbde14c53942dae11a5be389982d3ec9099` | Open draft, reports merge conflicts; proposes `lms-courses-december` | No current December dispatch choice on main; proposal/checks are not a completed December E2E run |
| [PR #227](https://github.com/TeneikaAskew/insights-collective/pull/227), merge `e6801d15bf1932bef5777557fd09563fd24fd323` | Readiness applied by run [52124631263](https://github.com/TeneikaAskew/insights-collective/actions/runs/52124631263) on `a7fd570`; live ledger/grants/triggers/counts verified | Readiness must exist; notes remain uninstalled. No second readiness apply |
| [PR #227 browser verification](https://github.com/TeneikaAskew/insights-collective/pull/227#issuecomment-8123856153) | Signed-out catalog RPC returned 200 and displayed the six ready courses | Resolves the earlier PGRST202 finding recorded in #225; not notes persistence or full app acceptance |
| [PR #224](https://github.com/TeneikaAskew/insights-collective/pull/224), [#225](https://github.com/TeneikaAskew/insights-collective/pull/225) | Game Plan/public navigation merged without DB migrations | Include them in current-main integration; no notes-installation evidence |
| [PR #226](https://github.com/TeneikaAskew/insights-collective/pull/226), [#228](https://github.com/TeneikaAskew/insights-collective/pull/228) | Rail/instructor-card/calendar fixes merged; tracker still requires served rail verification | Distinguish merged source from served-build evidence; keep same-build desktop/mobile regression gates |
| [PR #217](https://github.com/TeneikaAskew/insights-collective/pull/217) | CSV regression coverage also merged by this baseline | Retain current-main coverage; unrelated tests do not qualify notes |

Committed notes migration Git blob: `c085250c83cfb8543e110193c5ac926cb520548a`. Its contents match the notes proposal at this baseline. The exact fetched migration bytes were verified against their Git blob IDs. SHA-256: readiness `8b54aea2a234c1c1783028ecab44db7cffadcfdab481a1f4827e73a93cc90c81`; notes `587f015dcd1ad6403b3c9ac56f44d8bb8dd02119a94f8f8bf12bf0d89c6e4e68`. Recheck both identities on the later approved ref before dispatch. Git blob identity and file SHA-256 are different evidence. Preserve applied migration files, including historical status comments; correct operational status here, not by rewriting applied SQL.

## Read-only preflight and expected results

Run `proposals/main-project-preflight.sql` through the approved read-only operator connection, with `psql -X -v ON_ERROR_STOP=1` or the supported SQL reader. Finish the complete transaction; on any error roll it back. Keep outputs privately. Owner/superuser reads cannot establish end-user RLS behavior. No note contents or private account IDs are needed.

| Query | Expected result before notes installation | Stop condition |
|---|---|---|
| 1a | All five readiness signatures present | Missing signature or unexpected definition; do not reapply readiness |
| 1b | Six NULLs; function/trigger inventories empty | Any notes object, overload or collision exists; investigate partial/previous installation |
| 2 | Five helper signatures present | Any NULL. Notes authorization specifically uses `has_role(...,admin)`, not the broader readiness helpers |
| 3 | Two readiness witnesses TRUE, `tgenabled=O`, exact table/function bindings; definitions show publication BEFORE INSERT/UPDATE OF published and enrollment BEFORE INSERT | Missing, disabled, wrongly scoped or changed trigger; review all other triggers against the fresh inventory. #227 also recorded `update_content_items_updated_at` |
| 4 | 12 published parents historically; only the six allowlisted imported courses lack deliverable lessons; each has zero enrollments | Another held course, an unexpected published child, or a target enrollment |
| 5 | #227 recorded enrollments=34, published_courses=12, published_sections=25, published_lessons=64, roster_rows=7 | Capture fresh counts. Investigate any difference; legitimate intervening traffic requires a documented new baseline, not data repair |
| 6 | Readiness row=1, notes row=0, no later rows, latest `20261216050000`; no duplicate versions | Newer/unexpected version, duplicate, applied-but-unrecorded schema or recorded-but-missing schema. Reconcile read-only before proceeding |
| 7 | Five rows, fixed public search path, SECURITY DEFINER, no PUBLIC execute; catalog allows anon/authenticated, four helpers deny both | Any mismatch; compare function bodies to the committed migration |
| 8 | All six exact parents present/published/owned; one unpublished module each; 37 unpublished lessons total (6,7,4,7,7,6 by C1–C5,HBCU); zero target enrollments | Scope/count/flag drift. Also compare exact IDs, positions, settings checksums and timestamps with activation-manifest readback; counts alone are insufficient |
| 9 | Ready IDs=6; missing/unexpected IDs=0 | RPC/oracle mismatch, NULL/error, duplicate/unexpected IDs; repeat via actual anon and learner sessions |
| 10 | No cross-course lesson/module mismatch | Any row; never silently repair it in a preflight |

The six catalog-visible titles recorded by #227 are Advanced Machine Learning, Build Your First AI Game, Business Analytics with Python, Data Engineering Fundamentals, Introduction to Data Science, and Visualization with Tableau. Compare exact IDs from the fresh inventory, not titles alone.

Compare the complete ledger list to every lower version carried on the approved ref, including historical 8-digit versions. The atomic runner independently refuses missing lower versions. Latest-version checks alone do not prove lower-version completeness. A later migration or legitimate content change requires review of this preflight's expectations before a release decision.

## Separately approved notes installation and postflight

This is a future operator gate, not an instruction to run a migration now. After review, exact-ref checks, disposable December evidence and explicit owner approval for this single file, use the existing manual workflow with `migration=20261216050100_lesson_instructor_notes.sql`, `confirm=apply`, `verify_table=lesson_instructor_notes`. Use a reviewed ref containing #222's runner and the exact migration; run `npm run check:migrations` first. Never select ALL, RECONCILE, RECORD or `supabase db push` to bypass a refusal.

Run `proposals/instructor-notes-postflight.sql` only after that installation. Expected:

| Witness | Expected result |
|---|---|
| P1 | Readiness=1, notes=1, no later rows, latest `20261216050100` |
| P2 | Ordinary table, RLS enabled (FORCE RLS false as authored), trusted owner; only `staff_read_lesson_notes`, permissive SELECT TO authenticated, expression calls the exact access helper, no WITH CHECK; lesson PK, course/lesson FKs ON DELETE CASCADE, course index |
| P3 | Anon no table privileges; authenticated SELECT only, no INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER; service_role all seven; no PUBLIC table ACL or browser column grants |
| P4 | Exactly four notes signatures, fixed search_path=public, no PUBLIC/anon EXECUTE; access/read/save SECURITY DEFINER, authenticated/service execute; validator SECURITY INVOKER and no authenticated execute; access/read stable, save/validator volatile |
| P5 | Exactly one enabled BEFORE INSERT OR UPDATE row trigger on notes, bound to validator |
| P6 | Zero rows immediately after first schema install, before QA/import |
| P7 | Fresh query-5 counts unchanged; repeat preflight 2–5 and 7–10 to prove readiness/holds remain intact |

Review owners and full definitions against committed SQL, not merely booleans. A service-role SQL grant is not application authorization: note RPCs still require a non-NULL `auth.uid()` with course staff access. Trigger validation includes same-course association, immutable identity, positive revision and field size. FK cascade means deleting a lesson/course can destroy its notes; it is not a rollback method.

Do not rerun the entire preflight after installation: its notes-absent and ledger expectations intentionally change. Do not interpret P6=0 as an import check after QA has begun.

## Authorization tests — planned, not executed

Use real designated accounts and only the retained disposable unpublished fixture after separate authorization for fixture writes. Verify the stored role and exact course relationship privately. A read with SQL operator privileges, mocked test double, `SET ROLE authenticated` without the correct JWT identity, or service key is not a real-role pass. Keep credentials, person/fixture UUIDs and note text out of public evidence.

| Actor on the exact fixture lesson | Read/save RPC | Direct table SELECT | Direct table mutation |
|---|---|---|---|
| Actual protected admin role | Allowed, including draft lesson; empty authorized read returns exact course/lesson and revision 0 | Fixture note visible after create | Denied |
| Canonical course owner, independently tested | Allowed without relying on global instructor flag | Fixture note visible | Denied |
| Roster-only `course_instructors` user, role exactly `instructor` | Allowed without owner/admin/legacy assignment | Fixture note visible | Denied |
| Unrelated global instructor | Both deny SQLSTATE 42501 | No fixture rows under RLS | Denied |
| Ordinary learner, including enrolled learner where applicable | Both deny 42501 | No fixture rows | Denied |
| Legacy `course_assignments` only, or roster role other than instructor, without another qualifying grant | Both deny 42501 | No fixture rows | Denied |
| Anon | No RPC EXECUTE; denied (42501 or API permission/not-exposed error), never a successful notes response | Permission denied, not a successful empty staff read | Denied |
| Service-role JWT with no user subject | RPC authorization denies 42501 despite EXECUTE grant | Privileged direct path exists; never expose this key to a browser | Do not use as an end-user test |

For each authenticated negative actor test both RPCs separately, table SELECT and each INSERT/UPDATE/DELETE/TRUNCATE path against the isolated fixture. Mutating denial probes can write if the policy is broken: they are **future fixture tests**, never part of the read-only SQL or a probe against any of the original 42 lessons. Retain SQLSTATE plus API status/body; HTTP status alone does not distinguish denial, missing RPC, validation or conflict.

For positive actors, assert all five returned fields, exact identities, revision, updated_by=current actor and persisted reload. The access predicate returns false for mismatched/nonexistent course/lesson even for an admin. After revoking the roster fixture's sole qualifying assignment, fresh calls must deny; do not revoke real staff access. Switch accounts/course/lesson during delayed reads/saves: stale results cannot expose notes, enable an obsolete editor or overwrite another draft.

An authorized empty read is a JSON object with the requested course/lesson, five empty strings and revision 0; it is not a denial or a persisted row. An unrelated user must be denied before notes lookup, even when no note exists. Read-only role probes may select the access-helper boolean and identity/revision projections of the read RPC on the fixture; avoid logging note text.

Readiness regression gates remain separate: held/unpublished-course new enrollment refused; published-empty fixture refused with 23514; an existing designated Game Lab QA enrollment can still read/save. Those save/enrollment tests require authorized fixture/QA scope. Catalog returns the exact six ready IDs for anon and learner; quiz answers remain denied to learner and unrelated instructor. No existing learner record may be changed for these tests.

## Conflict, validation and UI tests — planned, not executed

Use exact reviewed migration bytes on a disposable loopback stack first, then repeat through real authenticated sessions on the designated private fixture. Use two independent connections at READ COMMITTED with both callers authorized; do not wrap both requests in a single rollback transaction.

| Case | Expected result and durable witness |
|---|---|
| Authorized create with expected revision 0 | Exactly five string fields; returned/stored revision 1, correct IDs/actor/time; fresh-session read matches |
| Concurrent creates, both revision 0 on the same empty lesson | Release both requests together, allow the winner to commit; exactly one success at revision 1, one 40001, exactly one row and winner's fields |
| Concurrent updates, both read the same revision r | Exactly one success at r+1, one 40001, one increment; fresh read has the winner's fields, not a mixture |
| Delayed stale update / repeat create / future positive revision | 40001; fields/revision/actor/time unchanged; no automatic retry using a refreshed revision |
| Missing/NULL/negative/max-int expected revision; NULL/non-object payload; missing/extra keys; non-string field; field over 20,000 characters | Authorized caller receives 22023, no row change. Test all five fields and exactly-20,000 boundary separately |
| Same invalid payload as an unrelated actor | 42501 first, with no note information leaked |
| Cross-course/nonexistent lesson and attempted identity move | RPC authorization rejects mismatched pair with 42501; trusted disposable-only trigger probe rejects identity/same-course violation with 23514 |
| Same revision on different lessons | Both independent saves succeed for their own exact IDs; late results cannot cross lesson/account drafts |
| Browser error/conflict/uncertain response | Losing draft remains in memory; show conflict/error, do not report success or persist to device storage; explicit reload/discard only |
| Tabs/reload/viewport | Inactive panels remain mounted and hidden; drafts survive tab switch; saved values return after reload; repeat at 1280 px and exactly 390 CSS px |

PR #223's current `verify.sql` checks schema/grants, admin create/read, roster update, a sequential stale-revision conflict, unrelated-course read denial, learner read/RLS denial and synthetic progression on its own stack. It does **not** execute a true concurrent pair, the full negative save matrix, anonymous runtime denial, every direct write denial, owner-only authorization or guided checkpoint UI persistence. Normal checks at its current head succeeded: [Security 50375186009](https://github.com/TeneikaAskew/insights-collective/actions/runs/50375186009), [PR Checks 50375185958](https://github.com/TeneikaAskew/insights-collective/actions/runs/50375185958), [CI/CD 50375185996](https://github.com/TeneikaAskew/insights-collective/actions/runs/50375185996). No workflow-dispatch runs were returned for that exact head by the connector; these green normal checks do not establish December runtime acceptance. Workflow/policy review, current-main conflict resolution, fresh exact-head checks after changes, guarded December dispatch on a registered reviewed ref, hash-bound artifacts and teardown remain required. A prior November-only 60-pass run is not December evidence. Use #223 or a reviewed equivalent; do not dispatch an unavailable choice on main or label backend progression a guided UI pass.

## Import gate for the 42 private notes

All previous gates must pass before import: notes installation/postflight, current-main exact-app CI/security, disposable December migration/role evidence, hosted real-role/persistence/concurrency tests, independent Dottie approval on the exact app commit/preview, and privacy disposition. Dottie has not been contacted or a new session arranged by this update.

Verify the private prepared file's SHA-256 independently:
`0e5d186c938882e940c50c51e51f6b5c4f5d5d6ace17388e57a7013e66205066`.
The importer checks the embedded source-master digest
`ea0175a5b02c04a8fa992c1951bdf7c216a44f1cda5598fff69e3914370536c9`;
it does **not** compute the prepared-file digest itself. The operator must verify both. Do not retrieve or publish private payloads merely to prepare this runbook.

Scope: 42 distinct exact lessons, C1=6, C2=7, C3=4, C4=7, C5=7, HBCU=6, Game Lab=5. Validate identity pairs and five string fields, 20,000-character server limits, matching sanitized source, and exact existing lessons. Keep private fixture rows separate from these 42 targets. Neither migration installation nor note import publishes a section/lesson.

The existing importer defaults to dry-run, signs in using the designated admin secret, reads the connected project's configuration (including its .env file), and uses only protected read/save RPCs for notes. Verify that the operator environment points to the approved main project without logging configuration/credentials. Run the dry-run only after authorization for that connected sign-in/read; expected first import: Pending=42, confirmed prior imports=0.

Actual implementation permits safe reruns: revision-0 targets are pending; revision-1 rows with all five fields exactly matching the payload are skipped; any other existing revision/content aborts before writing. Each pending save still uses expected revision 0, so a concurrent new note causes 40001 rather than overwrite. Matching revision-1 content is a skip criterion, not proof of who created it. The batch is **not atomic across 42 notes**: a late error/readback failure may leave an already committed prefix. Stop, privately reconcile every exact target through authorized reads, and preserve completed/uncertain writes; never delete/reset them to make a rerun pass or silently adopt a higher revision.

Only after separate import approval use the documented command with --apply. Read back all five fields for all 42 exact pairs privately; record IDs/revisions/checksum evidence without note text. Require the exact 42-target set, not a global table count (QA may have other notes). Repeat negative-role/API/network-response tests and `scan-release-artifacts.mjs dist --notes=<private prepared file>`. Keep payloads out of Git/history, bundles, seeds, lesson settings/content, public assets and browser storage. Confirm Game Lab content, enrollments and progression unchanged.

## Rollback safeguards and release gates

- Before install: a failed preflight is HOLD. Do not delete objects, renumber/replay readiness, insert/delete ledger rows, use tolerant reconciliation, or run the original published-parent-first Game Lab seed.
- Interrupted/failed install: #222's runner is ledger-first and atomic for the wrapped notes file. Re-read ledger **and** objects; do not infer rollback or success from a failed/green workflow. If commit status is uncertain, stop and reconcile read-only. Never blindly reapply.
- After install/import: `proposals/lesson-instructor-notes-rollback.sql` is a separately approved, preservation-first access hold. It revokes authenticated read/save EXECUTE and table SELECT, retaining every note, revision, audit field, trigger and ledger entry. It leaves service_role's privileged access and the access-helper boolean in place; it is not a service-key compromise remedy.
- Verify the access hold through real authenticated and anonymous sessions; table SELECT and read/save must be denied, and the builder must retain any unsaved draft and report unavailable. Compare private note row/revision/field snapshots with the pre-hold snapshot through a trusted operator. Restore only the three reviewed authenticated grants after the defect is fixed and gates rerun. Do not rerun CREATE TABLE or delete ledger rows to restore access.
- No destructive uninstall, cascade delete, truncate or note cleanup as rollback. Any later destructive proposal needs a verified protected export/restore plan and separate approval. Do not roll back already-installed readiness merely because notes fails: doing so removes enrollment/publication protections.
- Regenerate supported managed types, refresh the installed function fixture and update RPCS_AWAITING_INSTALL together after actual installation. #227 already removed catalog readiness; currently only read/save notes await install. Remove those two only when actually installed, never an assumed third pending name. Keep denied/malformed/uninstalled behavior tests.
- Current-main integration, independent QA and exact served `revision.json`/artifact/marker verification remain required, including #226 rail behavior at desktop/390 px. #227's catalog smoke pass does not qualify instructor notes or a future application tree.
- Before child activation, prove the six sections/37 lessons still held and all 42 notes verified. Use the existing exact-ID manifest, private owner approval, served commit and independent sign-off. Activate one course at a time only under separate approval, then same-build learner tests. Preserve Game Lab and existing learner work.
- On activation failure use the existing per-course strict drift-aware rollback; if legitimate edits prevent it, separately approve `hide_section_only`. Preserve parent publication intent, enrollment/progress and all stored notes. The notes access hold and course-visibility rollback are separate actions.

The release remains HOLD until evidence for each outstanding gate is attached privately to the exact approved ref/build. Documentation completion, merged SQL source and mocked tests do not authorize installation or import.
