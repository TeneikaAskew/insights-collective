# Guided lesson template

Guided lessons add interactive, checkpoint-based workshops to the existing LMS player. They do not add a content type, route, progress table, or permission model.

## Storage

A guided lesson is a normal `public.content_items` row with `type = 'page'` and a `settings.guidedLesson` object conforming to `GuidedLessonConfig` in `src/components/course/learn/guided/guidedLesson.ts`.

Each stage includes:

- stable id, title, duration, tool name/link, icon, learning objective, and plain-English instructions;
- an editable prompt template using `{{gameName}}` and `{{gameDescription}}`;
- expected output, evidence wording, and a learner-confirmed checkpoint;
- an accessible illustration with alt text and annotation, or an optional authorized image with source/date;
- optional fallback instructions and stage-specific text fields.

Activity options are shared by a `workshopId`. Custom activity text, edited prompts, and stage fields are stored in browser-local storage per learner and workshop. These drafts are device-local, not LMS submissions. Canonical completion remains in `content_item_progressions`; a checkpoint calls the existing progress mutation only after its required fields and confirmation are complete. Visiting, scrolling, Previous, and Next never complete a guided lesson.

## Reuse

`src/data/courseTemplates/aiGameLab.ts` is the source of truth for the first course. `scripts/emit-ai-game-lab-seed.ts` emits an idempotent SQL seed from that data. Fixed course/module/item UUIDs make reruns converge on the same rows without touching other courses.

For another workshop, create a new template with a different `workshopId`, stable stage ids, activity options, and one guided configuration per content item. The existing builder can rename, reorder, publish, or unpublish the resulting lessons like any other page. Its rich-text body editor does not currently provide a visual editor for `settings.guidedLesson`; template JSON is the supported authoring path for interactive fields.

## Visuals and access

The renderer uses the existing Soft Studio semantic tokens, shadcn controls, and Lucide icons in light and dark themes. Built-in walkthroughs are explicitly labeled as illustrations, not current product screenshots.

No RLS changes are needed. Existing published-course catalog policies govern discovery, existing enrollment policies govern learner access, and existing progression policies govern saved completion. The seed publishes only the new course and its own module/items; it neither changes nor exposes existing private courses.

## Context fields, citations, and optional labs

Besides the game-style `activity` picker, a lesson may define workshop-wide `context.fields` (for example Product name, Who is it for?, Describe the problem/experience). Prompts reference them as `{{fieldId}}`; blank fields render as a visible `[Label]` reminder. Stages may also set `promptSummary` (short card with an expandable full prompt), `sources` (deck slide citations), `contentStatus: 'pending-import'` (labeled scaffold banner) and `illustration.assetStatus: 'pending-import'` (empty, labeled screenshot slot — never a stand-in picture). `bonusLabs` on a lesson lists optional separate lab courses; they are links only and never count toward the host course's completion.

## One lab engine

Every guided lab renders through `GuidedLesson` and the shared parts in `GuidedLabParts.tsx` (StageCard with StageProgress, MediaReference with enlarge, PromptCard with short/full toggle and copy, CheckpointCard). Labs differ only in data: `activity` (game picker) or `context` fields, stage list (`stageOrder`), `optional`, and images. `GuidedLab.parity.test.tsx` enforces this. `stageOrders.ts` supplies stage order and the optional flag for rows seeded before those fields existed.

## Google AI Essentials pathway (draft)

`src/data/courseTemplates/googleAiEssentials.ts` defines five courses mapped to the 110-slide deck. All are `published: false`; Courses 1, 2, 3 and 5 are outlines only. Course 4 (seven lessons, 110 min) and the HBCU Horizons lab (six stages, 80 min) are mapped verbatim from the authored packages stored in `src/data/courseTemplates/imported/` (`course4_manifest.json`, `course4_source_traceability.csv`, `hbcu_lab_content.json`, instructor and student markdown). Images are CDN assets in `src/assets/guided-labs/`. Package prompt placeholders such as `[PRODUCT NAME]`, `[WHO]` and `[PROBLEM]` map to the product fields; the rest stay for learners to fill.

`scripts/emit-guided-course-seed.ts <course4|hbcu|outlines>` emits idempotent upserts via `buildGuidedCourseSeedSql`, which refuses to publish pending-import content. Re-import = replace the JSON in `imported/`, bump `contentVersion`, emit the seed. Nothing has been applied to the database from the draft. Before publishing: admin review, rights to republish slide images, current Google UI check.
