<!-- ABOUTME: Project-specific interface maintenance rules. -->
<!-- ABOUTME: Keeps admin view state consistent with refreshed course data. -->

# Admin interface
- Keep the selected admin course as an ID and derive its details from the current course list, so publish/unpublish refreshes cannot leave stale actions.
- Keep admin sidebar minimization in layout-local state; selecting a desktop menu link collapses it, while the bottom control restores it and mobile retains its scrolling navigation.
- Use the shared course publication guard for admin and builder publishing; check both primary ownership and course instructor assignments so either legitimate assignment satisfies readiness.
- Keep Preview independent of publication; use the shared title-specific confirmation control for admin Publish and Unpublish actions.
- Guided settings writes must match both the loaded updated_at and settings JSON in the UPDATE, return the stored row, and fail on zero rows; use the existing timestamp trigger to serialize concurrent writers without changing RLS.
- Resolve HBCU bonus availability from readable hosted course/module/content rows; allow unpublished records only in the authorized editing outline, never student preview.
- Require a readable published lesson in a published section on every app-side course publication path; empty delivery must not offer enrollment, playback, or completion because a published shell is not readiness.
- Ignore obsolete discussion reads after lesson/account changes; expose current failures with retry so navigation cannot report stale errors or false empty discussions.
- Clear permission state when account/course identity changes and ignore late role results; obsolete authorizations must not enable a different course editor.
- Public course lists (catalog, landing page, site search) go through `filterCatalogReadyCourses`: it asks `catalog_ready_course_ids` (published lesson in a published section) and uses the published-section read only when that function is not installed; any other failure hides courses.
- A function the app calls before it is installed is listed in `RPCS_AWAITING_INSTALL` (test double answers "not found", as live does) and removed when `db-functions.json` gains it, so tests never claim an uninstalled function exists.
- Instructor notes are a staff-only builder tab backed by their own table and two course/lesson-authorized RPCs; only builder files mount the panel, and note text never goes into learner settings, the bundle, seeds or device storage. Absent schema disables editing rather than falling back.
- Keep lesson editor tab panels mounted but hidden so switching tabs preserves drafts.
- Cited instruction changes require explicit source-to-step review so links cannot silently drift to other claims.
- Imported lessons whose source slides hold no picture render the slide words as native text cards (`illustration.slideText`), never an image slot; a missing picture is claimed only when the source inventory shows one.
- Database helpers created for triggers revoke EXECUTE from `anon` and `authenticated` explicitly; this project's default privileges grant them directly, so revoking from PUBLIC alone leaves them callable.
- Course seeds insert the parent as a draft, then children, and publish the parent last; reruns never change stored publication flags, because the readiness rule refuses a published parent without a published lesson.
- Course activation SQL is generated from an exact-ID manifest with stored pre-state checks and an audit snapshot; never hand-write a section-wide publication update, since it would publish rows nobody reviewed.

- The GitHub repository is public and this draft's history holds removed staff-only files: source leaves only through `scripts/release/export-release-candidate.mjs` (final tree, privacy-gated), never by pushing the branch.
- The public tree names no QA account, private fixture record, hosted-project address or draft link, and holds no one-off utility bound to the hosted project: those live in private Files and are listed in `docs/lms/release/public-export-exclusions.json`, which the export enforces on every added line.
- Public release files name no person: activation SQL reads the approved owner's profile id from a transaction-local setting set by `scripts/release/prepare-course-activation.mjs` (private approval record, output refused inside the repo; its private files are read and written only through `scripts/release/private-output.mjs`: 0600 files in a 0700 folder, replaced by rename, no symbolic link on the path) and fails closed unless it matches the manifest's salted commitment, the course owner and its roster; the export requires the private identities list.
- December migrations are rehearsed with `scripts/release/rehearse-local.sh` on a throwaway loopback server; rehearsal scripts refuse any non-loopback connection.

# Dependencies
- Routing is React Router 7 in declarative mode (`BrowserRouter`/`Routes`, no `future` prop, no data router); no 6.x release is free of high advisories.
- `package-lock.json` (CI installs and audits it) and `bun.lock` (the preview installs it) change together and resolve the same patched versions; fix advisories by raising declared floors or refreshing in range, never with overrides or forced audit fixes.

# Test harness
- CI tests that pin working-tree blob ids compute them in-process (sha1 of `blob <len>\0<bytes>`) instead of `git hash-object`, so they run where git subcommands are restricted.
- Tests that run bash with a controlled PATH spawn it with stdin closed (`stdio: ['ignore', ...]`): bash built with SSH_SOURCE_BASHRC sources the system bashrc for socket stdin and rewrites PATH.
- Tests that read named historical commits stay as they are; a missing object is an environment gap to report, never to fake.
