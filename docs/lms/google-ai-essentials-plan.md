# Google AI Essentials — five-course structure plan (DRAFT)

Source of truth: `src/data/courseTemplates/googleAiEssentialsManifest.ts` (tested in `__tests__/googleAiEssentialsManifest.test.ts`).
All five courses are `DRAFT`; nothing here is seeded or published.

| # | Course | Slides | Prereqs | Lessons | Content |
|---|--------|--------|---------|---------|---------|
| 1 | Understanding AI & Machine Learning | 1–31 | — | 6 (package titles) | needs authoring |
| 2 | Prompt Engineering with Gemini & AI Studio | 32–59 | 1 | 6 (package titles) | needs authoring |
| 3 | Responsible AI: Bias, Trust & Human Judgment | 60–66 | 1 | 5 (package titles) | needs authoring |
| 4 | Build Your First AI Product | 67–94 | 2, 3 | 7 core + 2 optional labs | imported from package |
| 5 | AI, Automation & Intelligent Workflows | 95–110 | 2 | 6 (package titles) | needs authoring |

Provenance labels: `source-deck` (deck via package traceability), `package-proposed` (five_course_pathway.json, ChatGPT-authored),
`provisional` (planning placeholder in this repo: outcomes, objectives, 10-minute durations, assessments for Courses 1, 2, 3, 5).

Lessons map to existing LMS types: readings and reflections are `page` items, labs are `page` + `settings.guidedLesson`,
knowledge checks use the existing quiz type. No new content type, route, progress store or permission change.

Blocked: the 110-slide deck and the two supplemental decks are not in the workspace, so Courses 1, 2, 3 and 5 have no slide
mapping, content or screenshots. Course 4 traceability starts at slide 65, overlapping Course 3. Confirm the boundary.
