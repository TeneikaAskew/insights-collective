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
