<!-- ABOUTME: Evidence and release gates for sourced narrative restoration and private instructor teaching notes. -->
<!-- ABOUTME: Distinguishes hosted readback, real-role browser checks, mocked tests and unapplied SQL. -->
# Narrative correction evidence

## Exact public lesson changes

Only instructions and public citations changed on these existing lesson settings; all other settings and identities were checked before writing. All 37 imported stages now match JSON-normalized authored templates.

| Existing lesson ID | Lesson | Change |
|---|---|---|
| a1e55000-0000-4000-8000-00000000c102 | AI Versus Automation: Interactive Cases | Component examples, sensor/reminder distinction, first-guess activity; correct manned/unmanned distinction |
| a1e55000-0000-4000-8000-00000000c104 | Three Types of Machine Learning | Hypothetical tax learning examples with no real-filing/legal guarantees |
| a1e55000-0000-4000-8000-00000000c105 | Large Language Models and Hybrid Systems | Freelancer tax-assistant analogy with verified-rule and human review |
| a1e55000-0000-4000-8000-00000000c106 | Google Search and Predictive Systems | “Hold up, wait a minute” prediction/context exercise and ranking caveat |
| a1e55000-0000-4000-8000-00000000c201 | AI and Authenticity: Dating and AI Responses | Self-paced bad-prompt demo and comparison |
| a1e55000-0000-4000-8000-00000000c203 | Everyday Tasks and Time-Saving Challenges | Everyday task examples, 3/5/5-minute brainstorm and optional 10-minute quick-win trial; measure savings |
| a1e55000-0000-4000-8000-00000000c204 | Personal Branding with AI | 5-minute draft and 5-minute polish with factual personal branding |
| a1e55000-0000-4000-8000-00000000c205 | Grounding and Structured Output | Friend-search and own-notes grounding analogies |
| a1e55000-0000-4000-8000-00000000c206 | AI Studio Generation Controls | Coffee, token-cap and streaming analogies; cumulative probability; seed and factuality caveats; supported-controls alternative and public Google links |
| a1e55000-0000-4000-8000-00000000c207 | Prompting Practice, Hallucinations, and Refinement | 5/5-minute refinement, vacation/book/meeting/promotion examples and contextual health/marketing examples with safeguards |
| a1e55000-0000-4000-8000-00000000c301 | Bias and Harm: Introduction | Possible service-animal/deepfake harms, not claimed events or policy outcomes |
| a1e55000-0000-4000-8000-00000000c304 | Reducing Bias and Harm in Products | Seven explicit accuracy, bias, privacy and human-review checks |
| a1e55000-0000-4000-8000-00000000c501 | What Is Automation? | Equal-work self-paced context-switching experiment; no population inference |
| a1e55000-0000-4000-8000-00000000c502 | Automation in Job Applications | Application/rejection timing and empathy without causal guessing |
| a1e55000-0000-4000-8000-00000000c503 | Understand the Workflow Before Automating | Consistent template fields and business-process/exception understanding |
| a1e55000-0000-4000-8000-00000000c505 | Why Combine AI and Automation? | 27% field-study resumption statistic, attributed 80/20 executive framing, AWS one-hour coding report; agents and verified workflows with adjacent clickable citations |

## Sources and scope

- Iqbal & Horvitz, CHI 2007: https://www.erichorvitz.com/CHI_2007_Iqbal_Horvitz.pdf — summary and results were read. 27 users over two weeks; 27% of task suspensions took more than two hours until resumption. Not a lost-work percentage or two wasted hours.
- Swami Sivasubramanian opinion, November 24, 2024: https://www.businessinsider.com/gen-ai-job-promotion-not-replacement-aws-vice-president-2024-11 — own bylined framing of 80% routine/20% higher-value work, not universal validation. His LinkedIn post is also linked for learners, but the direct fetch failed here; the bylined piece independently supplies the quote.
- AWS announcement, December 3, 2024: https://aws.amazon.com/about-aws/whats-new/2024/12/amazon-q-developer-generate-documentation-source-code/ — reported average one hour per day coding; documentation, testing, deployment and troubleshooting are other developer work, not seven lost hours. Fortune corroboration: https://fortune.com/2024/12/05/amazon-developers-spend-hour-per-day-coding/.
- Google model-specific controls: https://docs.cloud.google.com/gemini/platform/models/capabilities/content-generation-parameters and https://docs.cloud.google.com/gemini/platform/models/prompts/adjust-parameter-values — supported controls vary, top-p means cumulative probability mass, seed is not a guarantee.
- Slide 106 figures remain in private instructor source notes pending context/source or owner confirmation that they are illustrative. Category mapping is not inferred from text order.

## Hosted persistence and state

Commands: the one-off narrative sync utility (kept in private Files, not in the repository) as a preflight, then with `--apply`, then a dry run again. Actual designated QA admin role was checked through protected user_roles before writes. The first dry-run rejected non-JSON template undefined properties; comparison was corrected to the actual JSON representation before any write. Final preflight found exactly 16 permitted changes, each settings-only write matched ID, course ID, timestamp and settings baseline; each returned one row, with identical stored/readback settings and unpublished lesson flag. Final read found zero mismatches across all 37 lessons. No progress, enrollment, roster, course, section or title writes were made.

| Course | Parent flag/status | Sections (published/total) | Lessons (published/total) | Approved-instructor roster | Canonical instructor | Enrollments |
|---|---|---|---|---|---|---|
| Understanding AI & Machine Learning | true/published | 0/1 | 0/6 | 1 | NULL (roster is legitimate assignment) | 0 |
| Prompt Engineering with Gemini & AI Studio | true/published | 0/1 | 0/7 | 1 | NULL (roster is legitimate assignment) | 0 |
| Responsible AI: Bias, Trust & Human Judgment | true/published | 0/1 | 0/4 | 1 | NULL (roster is legitimate assignment) | 0 |
| Build Your First AI Product | true/published | 0/1 | 0/7 | 1 | NULL (roster is legitimate assignment) | 0 |
| AI, Automation & Intelligent Workflows | true/published | 0/1 | 0/7 | 1 | NULL (roster is legitimate assignment) | 0 |
| HBCU Horizons: Build a College Discovery App | true/published | 0/1 | 0/6 | 1 | NULL (roster is legitimate assignment) | 0 |
| Build Your First AI Game — Gemini to Antigravity | true/published | 1/1 | 5/5 | 1 | NULL (roster is legitimate assignment) | 2 |

## Private notes and authorization

The reusable UI and tests are present. Additive SQL/rollback are proposals only; no schema changes ran in the draft. Direct notes RPC checks for actual admin, instructor, student and anon returned 404/PGRST202: schema absent, not proof of working RLS. Import dry-run also stopped on absent schema before any write. All 42 existing lesson notes are prepared privately, including both labs; none is in templates or learner settings. Production read/save/conflict/least-privilege tests remain blocked on the main-project schema.

The instructor roster path is recognized in the editor without adding roles. Notes proposals enforce course/lesson ownership and protected admin/canonical/roster authorization separately; global instructor role is insufficient. No existing RLS/grants changed. Recursion review: helper reads no notes rows, validation trigger does not update itself, and save RPC compares the revision atomically.

## Real browser/API checks

- Real designated QA admin previews: C1–C5, HBCU and Game at 1280×1800 and exactly 390 CSS px; current stage card present; no horizontal page overflow. Course 2 coffee narrative and Course 5 adjacent citation links visible. These are admin previews, not ordinary learner activation.
- Real admin builder: absent-schema panel explains the block and offers retry, no save fields. Switching to Instructor notes and back preserves an unsaved guided objective; no original lesson edit was saved. Desktop/mobile screenshots inspected.
- Ordinary QA learner role is exactly student. All six imported direct lesson URLs deny content at desktop/390; Game plays in both sizes. No checkpoints or progress writes were made this turn.
- Ordinary learner, unrelated instructor and anonymous builder access denied in the actual UI. Direct learner content_items responses for the six return zero rows. Quiz correct_answer requested with limit=0 returns 403/42501 (no protected values retrieved).
- Browser network relay forwards actual reads/permission RPCs to the same hosted database, blocks writes and short-circuits telemetry; there is no alternate backend. Unit/service/panel tests use mocks and do not establish real notes permissions.

## Privacy and release gates

The original author ZIP/master/review and both lab archives are retained privately with verified bytes; no private source text or addresses are printed in learner content. Current template/source scan has zero tested personal chat/console/API-key patterns; student JSON has no presenter_note_excerpts, author master/review files and private notes payload are absent from app source. Redacted slide47 pointer remains the current imported image; the unused original pointer/history/CDN issue is not claimed revoked or removed. No deletion/history rewrite occurred.

See presenter-note-coverage.md for 57/57 excerpt dispositions, source truncation and missing deck. Original slides 93–94 remain unresolved/omitted. No fabricated images. Resume tool is unchanged.

Main-project course-readiness enforcement, notes schema/import + real-role/concurrency QA, Dottie independent retest, full real-Git/CI validation and outstanding historical asset/privacy disposition remain release gates. No child publication, merge, history squash or app deployment occurred.

## Verification commands and test attribution

- Focused command: `bun run test -- --run src/test/instructorNotesService.test.ts src/test/instructorNotesPanel.test.tsx src/test/instructorNotesProposal.test.ts src/data/courseTemplates/__tests__/googleAiEssentialsCourses.test.ts src/test/coursePermissionsIdentity.test.tsx src/hooks/__tests__/useCoursePermissions.test.tsx src/components/course/builder/guided/__tests__/GuidedLabEditor.test.ts src/components/course/builder/guided/__tests__/GuidedLabEditor.switch.test.tsx src/data/courseTemplates/__tests__/googleAiEssentials.test.ts src/data/courseTemplates/__tests__/googleAiEssentialsManifest.test.ts --maxWorkers=2` — 61/61 passed.
- Full command: `NO_COLOR=1 bun run test -- --run --maxWorkers=2 --reporter=default --reporter=json --outputFile=/tmp/narrative/full-suite.json`. The first run exposed 36 genuine test-provider regressions in CourseBuilder.lessonPersistence and CourseBuilder.unassigned; the newly mounted notes panel needs the app's QueryClientProvider. Test render boundaries were corrected without removing/weakening persistence assertions. A second run identified hidden-panel alerts being considered visible in the test environment: the tabs now use the native hidden attribute, and notes are first fetched only when opened while preserving drafts on later tab switches. Rerun evidence is recorded below when finished.
- Fingerprint: Bun 1.4.5, Node v24.23.0, Git 2.54.1, Python 3.13.18; project `/dev-server`; packages `/persist/node_modules`.
- Available baseline commits: b55c0fc, 579c36fe, 727166ae. Named historical objects 882e76d and a283f1c3 are absent (`git cat-file -t` fails); no blobs are fabricated. The previously matched baseline/candidate logs remain in `round4-evidence/test-logs` in Files. This turn's complete candidate run is not a new matched-baseline run.
- TruffleHog's 17 wrapper tests attempt fresh git init/allow-empty commits and fail with wrapper status 5 versus expected 0/1/2/6/8/10. These are simulated scanner tests, not a successful secret scan. Full normal Git/CI verification remains required; no security gate is waived by matching a baseline.
- Independent read-only review identified draft loss on tab switches and citation-index drift on instruction edits. Visited tabs now remain mounted/native-hidden, and the guided editor includes explicit citation step/label/link editing plus a required review confirmation when cited instructions change. Tests reject invalid/unsafe references and unreviewed reordered steps.

## Remaining owner decisions versus execution blockers

The owner has already approved publication intent, instructor assignments, corrections and the reviewed migrations; those are not new questions. Execution remains blocked at the draft schema boundary and required independent/release QA. The only unresolved content choice is a traceable source/context or deliberate-illustration confirmation for slide 106's 15/20/40/25 breakdown; until then it stays private. The original PowerPoint/complete notes may be supplied to settle the truncated excerpts and slides 93–94, but missing originals are not replaced with invented content.

## Notes on evidence limits

This turn verified current source artifacts and real role reads, not a complete historical revocation. The original slide47 hosted fetch was not confirmed in this sandbox, and no object was deleted. A corrected current image pointer does not revoke old immutable CDN links. Full release artifact scan follows the production build below; historical source links must be revoked in the owning services if still accessible. There is no GitHub connection available for dispatching normal full-history CI or contacting Dottie, so neither independent retest nor real-Git/CI success is claimed. The Supabase editor tool session expired during the turn; final readback used the existing authorized QA-admin/learner API sessions against the same hosted database, not a substitute backend.

Final targeted provider/persistence rerun: **41/41 passed** in CourseBuilder.lessonPersistence and CourseBuilder.unassigned. Final focused content/notes/citation/permissions run: **61/61 passed**. These are mocked/unit persistence tests; production instructor-note saves remain blocked on the unapplied schema. Final real browser repeat confirms native hidden tabs select correctly and preserve unsaved guided drafts.

Current serialized-template privacy scan: all 37 imported stages have zero tested private chat links, private console invitation links or API-key patterns; no presenter_note_excerpts, teaching_notes, source_references or original instructor-only slide 106 text in these templates. The protected 42-note payload has zero tested email/private-chat/private-console patterns. Original ZIP master/review retention was rechecked byte-for-byte against archive entries. This does not claim every historical asset is revoked or that the unavailable original deck was inspected.

## Areas affected

Course Builder lesson tabs, the generic lesson editor, guided-stage citation editing, instructor roster recognition, guided learner instruction/citation rendering, authored C1/C2/C3/C5 templates, 16 hosted lesson settings, new private-notes service/panel, unapplied notes table/RPC/RLS/validation proposals, guarded import/sync scripts and focused/persistence tests. No existing table policy, auth role, account, enrollment/progress/certificate, unrelated course or Resume tool was changed. No recurring job, email, subscription or edge function was added.

Fresh Git capability check this turn: `git init -q /tmp/narrative/git-capability` was explicitly refused by the sandbox. No workaround, fake commits, weakened assertions or scanner suppression was attempted. This confirms the local harness limit; it does not establish that the security wrapper passes in normal CI.

## Final full-suite result

Final candidate full run: **3,597 passed / 18 failed / 5 skipped**, three failed files, no introduced persistence failures remaining. The 18 failed tests are 17 unchanged TruffleHog wrapper tests plus the missing-882e76d check; gbJobHolds also has a suite-level missing-a283f1c3 load failure (19 failure entries total). The two original builder suites now pass all 41 assertions. These residual signatures match the retained fixed-baseline files and counts, but were not independently run in supported normal Git/CI this turn and are not waived. The release remains blocked.

## Production artifact and final build

`bun run build -- --outDir /tmp/narrative/release-build` passed (772 output files); this builds but does not publish. Full artifact scan, including JS/source maps/JSON/HTML: zero tested personal Gemini chat links, Cloud invitation links or Google API-key patterns; zero presenter_note_excerpts, original private master names, prepared staff payload filename, presenter biography or original erroneous 27%-lost-work text. Author master/review files are absent. Original unused slide47 pointer asset ID/object key/URL match zero artifact files (values not printed). Its CDN object/history may still be reachable; this scan is not revocation. Staff editor code/field names ship as UI, but no private note contents ship. Latest platform typecheck/build entry is build OK.
