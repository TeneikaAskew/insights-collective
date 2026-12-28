<!-- ABOUTME: Explicit main-project setup, private import and independent QA gates for lesson teaching notes. -->
<!-- ABOUTME: Records what is implemented in the draft without claiming unapplied policies or live note persistence. -->
# Instructor notes: main-project handoff

## Current implementation

- Course Builder → lesson → **Instructor notes** separates teaching notes, source references, discussion prompts, demo/self-paced guidance and timing from Learner content.
- Generic lesson editors also expose the reusable panel. The teaching panel is the instructor viewing/preview surface; there is no learner-player notes integration.
- Only plain text is edited/rendered. No unsafe HTML, public file, learner settings, browser template, local storage or anonymous fallback is used.
- Account/course/lesson keys isolate drafts and query results. After first opening notes, inactive tabs stay mounted (native hidden), so consulting notes does not discard guided-stage edits. Revisions and conflicts are explicit; a failed/uncertain save never reports success or blindly retries.
- The existing builder permission check now recognizes the caller’s own exact `course_instructors` roster assignment in addition to the legacy helper. This does not grant server permissions. Notes are independently authorized by the proposed RPC/RLS.

## Current release status (2026-12-27)

Readiness `20261216050000` is installed and verified in [PR #227](https://github.com/TeneikaAskew/insights-collective/pull/227); notes `20261216050100` remains uninstalled. PR #219's two migrations, #221's dependency remediation and #222's atomic runner have merged. Do not repeat readiness, create another notes migration or infer notes persistence from the catalog smoke check. [The release checks](instructor-notes-release-checks.md) and [main runbook](main-project-release-runbook.md) give the corrected read-only SQL, expected results, real-role/concurrency matrix and remaining gates. No hosted write or import is authorized by this update.

## Remaining main-project schema gate (separately authorized)

1. Review `docs/lms/proposals/lesson-instructor-notes.sql` against the existing committed `supabase/migrations/20261216050100_lesson_instructor_notes.sql` and its preservation-first rollback. Record the reviewed ref and full file SHA-256. The proposal and migration match at the reviewed December 27 baseline; no notes schema change was applied by this update.
2. Run read-only `proposals/main-project-preflight.sql`: readiness objects/version present; notes objects/version absent. Compare lower versions and fresh held-state snapshots. Only after review, qualifying disposable December evidence, migration-version checks and explicit owner approval may the operator select the existing notes filename in `db-migrate.yml` on the reviewed ref. Use #222's ledger-first atomic runner, never ALL/RECONCILE/RECORD or a second migration. After installation run read-only `proposals/instructor-notes-postflight.sql` and verify actual schema, grants and ledger together.
3. Confirm table grants: authenticated SELECT only, service-role ALL, no anonymous grants, no authenticated direct writes. RPC execution is revoked from PUBLIC/anon. Both RPCs authenticate `auth.uid()`, validate exact course/lesson ownership and check protected admin role, canonical ownership or exact instructor roster assignment. Global instructor status alone is not access.
4. Confirm RLS and recursion: the read policy calls a fixed-search-path security-definer helper that reads only courses/content_items/course_instructors/user_roles, never the notes table. The validation trigger returns the row and does not write recursively. Read and save RPCs authorize before accessing notes. The immutable identity validation and FK prevent cross-course misassociation.
5. After actual notes installation, regenerate managed types using the supported workflow, refresh `db-functions.json` and remove the two installed notes read/save names from `RPCS_AWAITING_INSTALL` in the same reviewed change. #227 already completed the readiness half; do not remove pending names before installation or assume a third pending RPC.

## Private import, no reseed

- Original ZIP and verbatim master/review are retained byte-for-byte under private Files metadata. The redacted master/review remain in private Files. None is imported by application code or committed as a teaching-notes payload.
- Prepared sanitized teaching notes cover **42 exact existing lessons**: C1 6, C2 7, C3 4, C4 7, C5 7, HBCU 6, Game 5. These notes have **not been imported**.
- Main-project import command, after schema and role QA: `bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json` (dry-run); then the same command with `--apply`. The designated admin password comes only from the process’s QA secret, never logs/chat.
- Independently verify the prepared-file SHA-256 below; the script checks the embedded source-master digest, not the prepared-file checksum. It validates all 42 exact course/lesson pairs and fields. Revision-0 targets are pending; revision-1 rows with all five fields exactly matching the payload are skipped on rerun; any other state aborts before writes. Every pending save requires revision 0 and readback. The batch is not atomic across all 42: on partial/uncertain failure preserve completed rows and privately reconcile exact IDs before any approved rerun. Never reset revisions or overwrite staff edits.
- Source-era incorrect claims are quoted only in staff source notes with correction warnings. Slide 106’s 15/20/40/25 figures are the owner-confirmed instructor/team example (Communications 15, Coding/Debugging 20, Documentation 40, Alerts/Monitoring 25), labelled as such with no methodology claimed. Raw private addresses and personal source links are retained only in the authoritative archive, not the sanitized teaching-note payload.

## Required real-role verification after application

Use the existing production backend and designated private QA fixture, not another database. No existing learner records may be changed.

| Actor | UI/API expected result |
|---|---|
| Actual admin | Read/save exact fixture notes; persisted readback; plain-text display |
| Canonical course owner (independent of admin/global instructor) | Read/save the exact fixture lesson; persisted readback |
| Exact course-roster instructor | Read/save same lesson, without adding any role |
| Unrelated global instructor | Denied RPC read/save; direct table returns no private rows |
| Ordinary student | No staff UI access; denied RPCs; no table rows or notes in lesson responses |
| Anonymous | No staff UI; no table/RPC grants; table permission denied rather than authenticated RLS-empty; no notes exposure |
| Assignment-only/non-instructor roster actor, with no qualifying owner/admin/roster-instructor access | Denied RPCs; no fixture rows |

- Test mismatched/nonexistent course/lesson IDs (even for admin), changed roster membership and account switches; all fail closed. Actual admin means `has_role(admin)`, not simply `has_admin_access`. Legacy course assignments/global instructor status are insufficient. A service-role grant does not bypass the RPC's non-NULL `auth.uid()` staff check; never use a service key as an end-user test.
- Two simultaneous revision-0 creates: exactly one winner and one `40001`. Two updates from the same revision: exactly one winner, one conflict, one increment. Check delayed A/B lesson saves independently.
- Test notes at 1280×1800 and exactly 390 CSS px; switching tabs preserves drafts, loading saved notes is an explicit discard, errors retain the draft, reload returns persisted text.
- Scan real learner responses and production artifacts for notes. No notes payload should be in content_items/settings or browser assets.
- Dottie must independently repeat the role, persistence/conflict and learner privacy checks before release. Cleanup only the exact private fixture/notes/progress IDs after that retest; do not delete original learner work.

## Rollback and release gates

The proposed rollback revokes authenticated table/RPC access but preserves notes in place; re-grant the reviewed privileges to restore. The ledger and stored notes remain intact; verify the access hold with real sessions and private readback before restoring only the reviewed grants. A destructive uninstall or lesson/course cascade delete is not supplied. Readiness enforcement is already installed and must remain intact before child activation; a notes failure does not justify removing its protections. This notes migration, live role/conflict QA, independent retest, full real-Git/CI regression validation and historical-asset privacy disposition remain gates; parent publication intent and the approved instructor's roster entries are preserved.
Prepared private payload SHA-256: `0e5d186c938882e940c50c51e51f6b5c4f5d5d6ace17388e57a7013e66205066`; 42 rows. This is a preparation checksum, not evidence of database import.

## Dottie safe fixture handoff

The retained Round 4 private fixture is course `<private-fixture-course-id>`, section `<private-fixture-section-id>`, and stages `<private-fixture-game-lesson-id>` / `<private-fixture-hbcu-lesson-id>`. The exact record IDs are in the private QA record, not in this repository. Verify these are still the disposable unpublished records before testing. Dottie uses designated QA instructor and ordinary QA learner identities; credentials are supplied through the project QA secret, not this handoff or logs. Builder: `/courses/<private-fixture-course-id>/builder?view=lesson&lesson=<private-fixture-game-lesson-id>`.

After main-project schema application, test notes/concurrent revisions on those copies only. The original-course 42-note payload is not QA seeding. Record exact notes/progression row IDs created by the designated QA learner. After independent approval, run the fixture cleanup utility kept in private Files as a dry run, verify its exact scope, then remove only that fixture through the normal authenticated API. The proposed notes FK deletes fixture notes with the copied lesson; confirm readback of zero notes for those exact IDs. Do not remove the fixture before Dottie's retest, widen learner access to it, or change existing learner progress. No independent Dottie session was arranged or executed through a connected service in this turn.
