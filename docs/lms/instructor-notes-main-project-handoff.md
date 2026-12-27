<!-- ABOUTME: Explicit main-project setup, private import and independent QA gates for lesson teaching notes. -->
<!-- ABOUTME: Records what is implemented in the draft without claiming unapplied policies or live note persistence. -->
# Instructor notes: main-project handoff

## Current implementation

- Course Builder → lesson → **Instructor notes** separates teaching notes, source references, discussion prompts, demo/self-paced guidance and timing from Learner content.
- Generic lesson editors also expose the reusable panel. The teaching panel is the instructor viewing/preview surface; there is no learner-player notes integration.
- Only plain text is edited/rendered. No unsafe HTML, public file, learner settings, browser template, local storage or anonymous fallback is used.
- Account/course/lesson keys isolate drafts and query results. After first opening notes, inactive tabs stay mounted (native hidden), so consulting notes does not discard guided-stage edits. Revisions and conflicts are explicit; a failed/uncertain save never reports success or blindly retries.
- The existing builder permission check now recognizes the caller’s own exact `course_instructors` roster assignment in addition to the legacy helper. This does not grant server permissions. Notes are independently authorized by the proposed RPC/RLS.

## Exact required main-project step (not executable in this draft)

1. Review `docs/lms/proposals/lesson-instructor-notes.sql` and its preservation-first rollback. The draft cannot create tables, policies, functions or migration files, so no schema change was applied here.
2. In the **main project**, turn this reviewed proposal into a uniquely versioned migration through the supported migration authoring workflow. Run the migration-version check and the existing `db-migrate.yml` workflow on the ref containing that migration (not a ref lacking it). Record the matching migration ledger and query the live objects after application. Do not copy a migration into this draft or run DDL here.
3. Confirm table grants: authenticated SELECT only, service-role ALL, no anonymous grants, no authenticated direct writes. RPC execution is revoked from PUBLIC/anon. Both RPCs authenticate `auth.uid()`, validate exact course/lesson ownership and check protected admin role, canonical ownership or exact instructor roster assignment. Global instructor status alone is not access.
4. Confirm RLS and recursion: the read policy calls a fixed-search-path security-definer helper that reads only courses/content_items/course_instructors/user_roles, never the notes table. The validation trigger returns the row and does not write recursively. Read and save RPCs authorize before accessing notes. The immutable identity validation and FK prevent cross-course misassociation.
5. Regenerate managed database types using the supported platform workflow; do not hand-edit generated types. The draft deliberately uses the narrow RPC boundary until those types exist.

## Private import, no reseed

- Original ZIP and verbatim master/review are retained byte-for-byte under private Files metadata. The redacted master/review remain in private Files. None is imported by application code or committed as a teaching-notes payload.
- Prepared sanitized teaching notes cover **42 exact existing lessons**: C1 6, C2 7, C3 4, C4 7, C5 7, HBCU 6, Game 5. These notes have **not been imported**.
- Main-project import command, after schema and role QA: `bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json` (dry-run); then the same command with `--apply`. The designated admin password comes only from the process’s QA secret, never logs/chat.
- The script validates the reviewed source hash, all 42 authorized course/lesson pairs and field lengths. It requires revision 0 and stops rather than overwriting an instructor’s existing notes. Each write uses the protected save RPC and readback. A partial failure stops; preserve completed rows, reconcile exact IDs, and do not blindly restart/import over them.
- Source-era incorrect claims are quoted only in staff source notes with correction warnings. Slide 106’s 15/20/40/25 figures are the owner-confirmed instructor/team example (Communications 15, Coding/Debugging 20, Documentation 40, Alerts/Monitoring 25), labelled as such with no methodology claimed. Raw private addresses and personal source links are retained only in the authoritative archive, not the sanitized teaching-note payload.

## Required real-role verification after application

Use the existing production backend and designated private QA fixture, not another database. No existing learner records may be changed.

| Actor | UI/API expected result |
|---|---|
| Actual admin | Read/save exact fixture notes; persisted readback; plain-text display |
| Exact course-roster instructor | Read/save same lesson, without adding any role |
| Unrelated global instructor | Denied RPC read/save; direct table returns no private rows |
| Ordinary student | No staff UI access; denied RPCs; no table rows or notes in lesson responses |
| Anonymous | No staff UI; no table/RPC grants; no notes exposure |

- Test mismatched course/lesson IDs, changed roster membership and account switches; all fail closed.
- Two simultaneous revision-0 creates: exactly one winner and one `40001`. Two updates from the same revision: exactly one winner, one conflict, one increment. Check delayed A/B lesson saves independently.
- Test notes at 1280×1800 and exactly 390 CSS px; switching tabs preserves drafts, loading saved notes is an explicit discard, errors retain the draft, reload returns persisted text.
- Scan real learner responses and production artifacts for notes. No notes payload should be in content_items/settings or browser assets.
- Dottie must independently repeat the role, persistence/conflict and learner privacy checks before release. Cleanup only the exact private fixture/notes/progress IDs after that retest; do not delete original learner work.

## Rollback and release gates

The proposed rollback revokes authenticated table/RPC access but preserves notes in place; re-grant the reviewed privileges to restore. A destructive uninstall is not supplied. The separate course-readiness enforcement proposal is still required before child activation. This notes migration, live role/conflict QA, independent retest, full real-Git/CI regression validation and historical-asset privacy disposition remain gates; parent publication intent and the approved instructor's roster entries are preserved.
Prepared private payload SHA-256: `0e5d186c938882e940c50c51e51f6b5c4f5d5d6ace17388e57a7013e66205066`; 42 rows. This is a preparation checksum, not evidence of database import.

## Dottie safe fixture handoff

The retained Round 4 private fixture is course `<private-fixture-course-id>`, section `<private-fixture-section-id>`, and stages `<private-fixture-game-lesson-id>` / `<private-fixture-hbcu-lesson-id>`. The exact record IDs are in the private QA record, not in this repository. Verify these are still the disposable unpublished records before testing. Dottie uses designated QA instructor and ordinary QA learner identities; credentials are supplied through the project QA secret, not this handoff or logs. Builder: `/courses/<private-fixture-course-id>/builder?view=lesson&lesson=<private-fixture-game-lesson-id>`.

After main-project schema application, test notes/concurrent revisions on those copies only. The original-course 42-note payload is not QA seeding. Record exact notes/progression row IDs created by the designated QA learner. After independent approval, run the fixture cleanup utility kept in private Files as a dry run, verify its exact scope, then remove only that fixture through the normal authenticated API. The proposed notes FK deletes fixture notes with the copied lesson; confirm readback of zero notes for those exact IDs. Do not remove the fixture before Dottie's retest, widen learner access to it, or change existing learner progress. No independent Dottie session was arranged or executed through a connected service in this turn.
