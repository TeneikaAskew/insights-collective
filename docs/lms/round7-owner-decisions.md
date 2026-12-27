<!-- ABOUTME: Records the owner decisions executed on Dec 16, 2026 with live readback, and what stayed gated. -->
<!-- ABOUTME: Evidence only; no credentials, private links or private picture content. -->

# Round 7 — owner decisions executed (Dec 16, 2026)

Existing production database and existing draft only. No reseed, no new course, no section or lesson published, no application release, no schema change.

## 1. Primary owner

The approved instructor resolves to exactly one profile (identity held in the private approval record; roles unchanged). Before: `courses.instructor_id` NULL on all seven; one roster row each for that profile.

Guarded update through the designated QA admin session (the same field the admin course form writes), one course per request, matched on `id`, `instructor_id IS NULL` and the loaded `updated_at`; each returned exactly one row.

| Course | Published / status (unchanged) | Primary owner | Roster rows | Enrolments |
|---|---|---|---|---|
| Understanding AI & Machine Learning (`…c1`) | true / published | approved instructor | 1 | 0 |
| Prompt Engineering with Gemini & AI Studio (`…c2`) | true / published | approved instructor | 1 | 0 |
| Responsible AI: Bias, Trust & Human Judgment (`…c3`) | true / published | approved instructor | 1 | 0 |
| Build Your First AI Product (`…c4`) | true / published | approved instructor | 1 | 0 |
| AI, Automation & Intelligent Workflows (`…c5`) | true / published | approved instructor | 1 | 0 |
| HBCU Horizons (`…b2`) | true / published | approved instructor | 1 | 0 |
| Build Your First AI Game (`…0045`) | true / published | approved instructor | 1 | 2 |

Readback after: 7 roster rows (no duplicates), 2 enrolment ids, 7 section rows and 42 lesson rows byte-identical to before (ids, flags, timestamps); roles unchanged.

Access after the change (real sign-ins): ordinary learner, unrelated instructor and visitor each read 0 sections and 0 lessons for the six imported courses; quiz answer column refused (`42501`); the enrolled QA learner still reads Game Lab's 5 lessons.

Impact: `is_course_instructor` and the publication guard now recognise an owner on these seven; the admin course list shows the approved instructor. No policy, function or grant changed; no recursion surface touched.

## 2. Slide 94 Transformer Explainer — added to Course 1 as an optional extra

Pack received: `Insights_Transformer_Slide94_Original_Media.zip` (SHA-256 `c8b9fa29…914e92df`), kept unchanged in private Files (`private-authoring/`).

- Files, both matching the pack's own manifest: video `d882e250…11221a948` (3,668,481 bytes, 3 min 56 s, 1970×1314, no sound track) and poster `4b0d0645…2b12a09e` (817,362 bytes). Hosted unedited; the hosted bytes hash to the same values.
- Content review before use: 24 frames across the recording plus every address-bar strip were inspected. It is a private-window screen recording of the public Transformer Explainer page; no account name, e-mail, bookmark, other tab or personal address appears. The typed sentences are casual example text.
- Rights: the tool shown is open source under the MIT License (Polo Club of Data Science, Georgia Tech); the lesson credits it with a link. The recording itself is the instructor's deck material.
- Placement: lesson `gae-c1-l05` "Large Language Models and Hybrid Systems" only, below the lesson picture, labelled "Optional extra", with a written description for learners who cannot watch it. The lesson picture, prompt and checkpoint are unchanged; Course 4 is unchanged (slide 93 is empty, slide 94 is this recording).
- Stored lesson `a1e55000-…c105` updated by guarded settings compare-and-swap and read back; still unpublished; follow-up dry run reports 0 differences (37/37).
- Seen working in the QA admin preview at 1280 and 390 px wide: card shown, video plays, no sideways scrolling.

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
