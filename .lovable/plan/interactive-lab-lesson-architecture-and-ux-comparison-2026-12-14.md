# Interactive lab lesson: architecture and UX comparison

## Already built (stop point, not continued)
Commits `d1149bad` and `788cd17c` already added a minimal lab template inside the existing player:
- `src/components/course/learn/guided/guidedLesson.ts` + `GuidedLesson.tsx` — renderer driven by `content_items.settings` on a normal `page` item. No new content type, route, table or RLS.
- `LessonViewer.tsx` (line ~75) swaps in GuidedLesson when settings hold a guided config; `CourseLearn.tsx` (~318) only accepts completion from an explicit checkpoint.
- Course "Build Your First AI Game" (`a17e0000-…0045`) is live in the catalog data; the new player is in preview only (app not published).
No further work happens until you approve.

## Current vs proposed learner experience
| | Plain page lesson (today) | Guided lab lesson (built) |
|---|---|---|
| Content | Static rich text | Stages, choices, editable prompts, tool links |
| Completion | Scroll / Next / Mark done | Only an explicit checkpoint |
| Progress | Existing progress rows | Same rows; drafts kept on the device only |
| Route / navigation | `/courses/:id/learn/...` | Same route, same sidebar |

## Risks and incompatibilities
- Instructors cannot edit guided settings in the course builder yet; it is template data only.
- Drafts live on one device; switching device loses unsaved answers (completion is safe).
- Guided lessons count toward certificates only via checkpoint; older progress logic unaffected.
- Production shows the course but renders it as plain pages until the app is published.

## Minimal next steps (choose at the gate)
1. Keep as is — publish the app so production uses the lab player.
2. Add a small builder panel to edit guided settings (`LessonEditView`), no schema change.
3. Roll back: unpublish the course (data change only, code stays dormant).

## Technical details
Affected files if option 2: `src/components/course/builder/LessonEditView.tsx` (new settings section), `guidedLesson.ts` (validation export), one focused test. No migration, no RLS, no new route, so no recursion risk.

## Approval gate
Reply with 1, 2 or 3. Nothing is coded or published before that.
