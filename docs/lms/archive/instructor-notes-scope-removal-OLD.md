<!-- ABOUTME: Why the instructor-notes setup files are archived here and what must not be done with them. -->
<!-- ABOUTME: Owner scope change of 2026-12-16: instructor notes are not part of the Google AI Essentials release. -->

Superseded on 2026-12-17: the owner confirmed instructor notes ARE wanted, as a required, secure course-builder capability. The text below records the short-lived removal and no longer applies; the notes files are back in their original places.
# Instructor notes: archived, not part of the release

The owner removed instructor notes from the Google AI Essentials release on 2026-12-16 ("I don't need any instructor notes").

- No notes table, database function, migration or 42-note import is created for this release.
- The lesson editor has no Instructor notes tab. `InstructorNotesPanel.tsx` and `instructorNotesService.ts` stay in the source tree unmounted, so nothing in the app calls them; `src/test/instructorNotesOutOfScope.test.ts` fails if any app file imports them again.
- The files in this folder (`*-OLD.*`) are the earlier proposal, rollback, hand-off and import script, kept for history only. Do not run them.
- The private historic notes stay in private storage outside the project. They are never added to learner lesson settings, the app bundle or public assets; `scripts/qa/scan-release-artifacts.mjs --notes=<private file>` still proves that on every build.

Bringing notes back is a separate, owner-approved piece of work with its own review.
