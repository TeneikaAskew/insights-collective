# Google AI Essentials — five-course structure plan (DRAFT)

Source of truth: `src/data/courseTemplates/googleAiEssentialsManifest.ts` (tested in `__tests__/googleAiEssentialsManifest.test.ts`).
Lesson mapping is read from the author's package in `src/data/courseTemplates/imported/authoritative/` (110 slides verified by the author).
All five courses are `DRAFT`. Nothing is seeded or published.

| # | Course | Slides | Prereqs | Lessons | Content |
|---|--------|--------|---------|---------|---------|
| 1 | Understanding AI & Machine Learning | 1–31 | — | 6 imported | authored package, review required |
| 2 | Prompt Engineering with Gemini & AI Studio | 32–59 | 1 | 7 imported | authored package, review required |
| 3 | Responsible AI: Bias, Trust & Human Judgment | 60–64 | 1 | 4 imported | authored package, review required |
| 4 | Build Your First AI Product | 65–94 | 2, 3 | 7 core + 2 optional labs | imported from package (unchanged) |
| 5 | AI, Automation & Intelligent Workflows | 95–110 | 2 | 7 imported | authored package, review required |

Boundary: Course 3 ends at 64, Course 4 starts at 65. Slide 76 (Harm & Bias) is reused inside Course 4's evaluation lesson.
Courses 1, 2, 3, 5 come from `imported/authoritative/remaining_courses_content.json` via `googleAiEssentialsCourses.ts`
(24 guided lessons, 20 with an extracted slide image, 4 with a labeled empty slot). The package titles all four courses
"AI, Automation & Intelligent Workflows"; the verified pathway titles are used instead. Presenter-note excerpts stay in the
JSON for instructors and are not shown to learners. Seed: `bun scripts/emit-guided-course-seed.ts authored` (unpublished only). Optional labs never count toward Course 4 completion.

Seed gate: seed SQL writes to the live backend even from a draft. Dry-runs on 2026-12-14 (before and after the Courses 1, 2, 3, 5 import) found no existing course, module or
lesson with the pathway's ids (`a1e55000-…`) or titles. No seed has been run; it needs explicit confirmation.
