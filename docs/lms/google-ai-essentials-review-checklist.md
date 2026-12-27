# Google AI Essentials — pre-seed review checklist (DRAFT)

The six hosted course shells exist and read Published as of the Dec 14 retest; their modules/lessons remain unpublished. This checklist is an educational/privacy release gate, not permission to change those flags or repeat the seed.

## Lessons with no extracted image (source asset needed)

| Course | Lesson id | Lesson | Slides |
|---|---|---|---|
| 1 | gae-c1-l03 | What Is AI? | 21, 22 |
| 2 | gae-c2-l02 | Context, Instruct, Refine | 37 |
| 3 | gae-c3-l04 | Reducing Bias and Harm in Products | 64 |
| 5 | gae-c5-l01 | What Is Automation? | 95, 96, 97 |

These show a labeled "Source asset needed" slot. No full-slide render or diagram file was supplied; none was generated.

## Accuracy flags for instructor review (not shown to learners)

| Course | Lesson id | Lesson | Slides | Flag |
|---|---|---|---|---|
| 1 | gae-c1-l04 | Three Types of Machine Learning | 23–23 | Illustrative tax use cases in slides are teaching examples, not confirmed product-implementation facts. |
| 1 | gae-c1-l05 | Large Language Models and Hybrid Systems | 24–25 | Illustrative tax use cases in slides are teaching examples, not confirmed product-implementation facts. |
| 2 | gae-c2-l05 | Grounding and Structured Output | 43–43 | Google interfaces, model controls, and parameter limits can change; verify the live UI before teaching. |
| 2 | gae-c2-l06 | AI Studio Generation Controls | 44–50 | Google interfaces, model controls, and parameter limits can change; verify the live UI before teaching. |
| 3 | gae-c3-l02 | Deepfakes, Authenticity, and Trust | 61–61 | Preserve source-era context; do not imply media or legal incidents were independently reverified. |
| 3 | gae-c3-l03 | Hallucinations and Real-World Consequences | 62–63 | Preserve source-era context; do not imply media or legal incidents were independently reverified. |
| 5 | gae-c5-l04 | Applicant Tracking Systems and Rule-Based Filtering | 102–102 | Do not generalize about all ATS tools from one rule-based filtering example. |
| 5 | gae-c5-l05 | Why Combine AI and Automation? | 103–106 | Statistics presented in the deck require source verification before presenting as confirmed facts. |

Also review: every lesson in Courses 1, 2, 3, 5 carries the note that Google screens shown are source-era and may differ today.

## Privacy audit

- Personal Gemini chat links (gemini.google.com/app/…) and one Google Cloud console link with session parameters were replaced in the instructor copies with: "personal chat/console link removed for privacy; ask the instructor for the original". Affected: gae-c1-l01, gae-c2-l01, gae-c2-l04, gae-c2-l07.
- Learners get `remaining_courses_student.json`, which has no presenter-note excerpts. Tests block chat links, console session links and API-key patterns in shipped content.
- Slide 47 source prompt pixels were deterministically masked in the asset-map reference; OCR of the safe copy finds zero addresses. Fictional status was not assumed. The original archive/old pointer and instructor-copy sample text remain a release review gate; the primary hosted lesson still selects slide 48.
- gae-c3-l01 notes cite a public TikTok creator video. Confirm citation is wanted.
- The original links remain in git history of this draft (commit 3755d936). Recommended release approach: squash the reviewed clean tree into main so private-link historical commits do not enter main; do not merge or rewrite history without explicit approval. Review author-only files separately before release.
- Slide 2 text names the instructor and her credentials; this is source deck content.

## Seed gate

- `bun scripts/emit-guided-course-seed.ts <course4|hbcu|authored>`: 9 / 8 / 32 upserts, all `published=false`, `status='draft'`.
- The outline seed target was removed so a rerun can never replace authored Course 1, 2, 3, 5 text.
- Historical pre-seed dry run found no collisions; the hosted records now exist. Do not repeat the seed as part of the retest fixes.
- Seed SQL targets the live backend even from this draft. Needs explicit approval.
