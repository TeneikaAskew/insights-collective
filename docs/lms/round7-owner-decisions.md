<!-- ABOUTME: Records the owner decisions executed on Dec 16, 2026 with live readback, and what stayed gated. -->
<!-- ABOUTME: Evidence only; no credentials, private links or private picture content. -->

# Round 7 — owner decisions executed (Dec 16, 2026)

Existing production database and existing draft only. No reseed, no new course, no section or lesson published, no application release, no schema change.

## 1. Primary owner

Nikki Askew resolves to exactly one profile (`47cf8181-…`, roles admin + student, unchanged). Before: `courses.instructor_id` NULL on all seven; one roster row each for her.

Guarded update through the designated QA admin session (the same field the admin course form writes), one course per request, matched on `id`, `instructor_id IS NULL` and the loaded `updated_at`; each returned exactly one row.

| Course | Published / status (unchanged) | Primary owner | Roster rows | Enrolments |
|---|---|---|---|---|
| Understanding AI & Machine Learning (`…c1`) | true / published | Nikki | 1 | 0 |
| Prompt Engineering with Gemini & AI Studio (`…c2`) | true / published | Nikki | 1 | 0 |
| Responsible AI: Bias, Trust & Human Judgment (`…c3`) | true / published | Nikki | 1 | 0 |
| Build Your First AI Product (`…c4`) | true / published | Nikki | 1 | 0 |
| AI, Automation & Intelligent Workflows (`…c5`) | true / published | Nikki | 1 | 0 |
| HBCU Horizons (`…b2`) | true / published | Nikki | 1 | 0 |
| Build Your First AI Game (`…0045`) | true / published | Nikki | 1 | 2 |

Readback after: 7 roster rows (no duplicates), 2 enrolment ids, 7 section rows and 42 lesson rows byte-identical to before (ids, flags, timestamps); roles unchanged.

Access after the change (real sign-ins): ordinary learner, unrelated instructor and visitor each read 0 sections and 0 lessons for the six imported courses; quiz answer column refused (`42501`); the enrolled QA learner still reads Game Lab's 5 lessons.

Impact: `is_course_instructor` and the publication guard now recognise an owner on these seven; the admin course list shows Nikki as instructor. No policy, function or grant changed; no recursion surface touched.

## 2. Slide 94 Transformer Explainer — not imported

`Insights_Transformer_Slide94_Original_Media.zip` is not in the project uploads or Files. Nothing was added to Course 1's Large Language Models lesson, and no substitute was created. Needed: attach the pack (video + poster). Then: verify hashes, host both, add as supplementary content to `gae-c1-l05`, sync that one stored lesson by exact id.

## 3. Course 5 lesson 5 — instructor/team example

Learner text now reads, as an "instructor/team-supplied example": Communications 15%, Coding/Debugging 20%, Documentation 40%, Alerts/Monitoring 25%, stated to be one team's internal example and not a measured industry statistic. No methodology is described. Stored lesson `a1e55000-…c505` updated by guarded settings compare-and-swap and read back; still unpublished; follow-up dry run reports 0 differences (37/37). The private staff note for that lesson carries the same confirmation (payload checksum in the notes handoff; previous payload kept beside it).

## 4. Slide 47 original — removed after preservation

- Kept (private Files, not in the repository or build): the authored-content archive containing the original picture, plus a standalone copy. SHA-256 of both and of the hosted object before removal: `820059e9…2938906` (286,640 bytes) — byte-identical.
- Dependencies checked before removal: no source import, no reference in 198 stored course/section/lesson rows, none in the build.
- Removed: the hosted original object and its pointer file `course2_lesson12_slide47_2.jpg.asset.json`. The original address now returns 404 on the preview and the public domain.
- Unchanged and working: the redacted learner picture (200, image/png), still the only picture mapped for slide 47.
- Not changed: repository history. Earlier draft commits still name the removed object's address, which no longer resolves.

## 5. Still gated

| Gate | State |
|---|---|
| Readiness enforcement migration | Not applied — main project only |
| Instructor-notes migration, role QA, 42-note import | Not applied / not imported — main project only |
| Full-history CI run | Not run — no repository connection in this workspace |
| Independent retest | Not arranged — no channel from the draft |
| 6 sections + 37 lessons activation, application release | Not done |

## 6. Tests

Focused: picture-pointer and course-content checks, 20 passed. Full suite (`NO_COLOR=1 npx vitest run --maxWorkers=2`): 3,635 passed / 18 failed / 5 skipped; build OK. The 18 are the same sandbox-bound checks as before (17 secret-scan tests that need `git init`, 2 files reading commits absent from this history) and are not counted as passed; they need the repository's own CI.
