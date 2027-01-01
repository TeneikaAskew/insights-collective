# Google AI Essentials integration — open work

- [x] Round 6: text-only slides as text cards, claim qualifiers with references, ten hosted lessons synced (37/37 match), readiness proposal reviewed and tightened, new readiness/notes/picture checks, artifact scan, runbook and retest checklist.
- Main project: apply readiness enforcement, then instructor notes (merged to main as ebaf581b, not yet applied to the live database), verify live, refresh the function list, run the role tests, then import the 42 private notes (docs/lms/main-project-release-runbook.md) — cannot be done from a draft.
- Real Git/CI run of the full suite (18 sandbox-only failures must pass there) — needs repository access.
- Dottie's independent retest (docs/lms/dottie-retest-checklist.md) — waits on her.
- Controlled activation of 6 sections + 37 lessons and the application release — only after the gates above.
- [x] Round 7: approved instructor set as primary owner on seven courses, Course 5 instructor/team example, slide 47 original removed after preservation (docs/lms/round7-owner-decisions.md).
- [x] Slide 94 Transformer Explainer video and poster added to Course 1 LLM lesson as an optional extra (docs/lms/round7-owner-decisions.md).
- [x] PR #219 reviewed read-only (docs/lms/pr219-review.md): one required change (remove default table privileges on the notes table), function fixture refresh after applying; notes answers now checked for lesson identity and revision.
- [x] Round 9 (owner scope change, 2026-12-16): instructor notes removed from the release and the editor, catalog asks the lesson-level readiness check with a fail-closed fallback, /revision.json commit stamp, learner/instructor release check at 1280 and 390 px.
- [x] Round 8 (Dottie HOLD, 2026-12-16): exact-ID activation and rollback files with pre-state checks and audit snapshot, runbook reordered so the reviewed app is served before any lesson is public, seeds publish the parent last, served-release check, retest gaps listed (docs/lms/round8-release-gates.md).
- [x] Dependency advisories patched in this draft: production audit 0, full audit 2 build-only moderates left (docs/lms/release/dependency-advisories.md). Still red on main and PR #219 until these commits reach main; needs the GitHub end-to-end run first.
- [x] Round 10 (owner, 2026-12-17): instructor notes restored as a required staff-only builder tab; runbook, Dottie scope and release checks include notes again; refusal checks added for learner, unrelated instructor and signed-out.
- [x] Round 11 (2026-12-17): newest main commit brought in; staff-only HBCU instructor guide moved to private Files; history-free release-candidate export with privacy gate (docs/lms/release/release-candidate-export.md); December migrations rehearsed locally; real-role 390 px QA steps (docs/lms/release/dottie-390-role-qa.md).
- [x] Round 12 (2026-12-17): PR heads rechecked live, #222 ledger-first runner rehearsed with the December files (0 failures, F-E closed), live ledger order preflight clean, dependency state compared with #221, merge and dispatch order in docs/lms/release/github-handoff.md.
- GitHub merges in order #221, #222, #219 and the migration dispatch: no GitHub API connection in this workspace; steps in docs/lms/release/github-handoff.md.
- Draft release-candidate PR on GitHub: must be created from the export by someone with repository write access; never by pushing or accepting this draft while the repository is public.
- Roster-only QA instructor fixture (one account, one roster row on the private fixture) — needs a main-project write.

- [x] Add eight website design resources to Course 2 Personal Branding; stored guide verified (8 correctly aligned links), visibility and checkpoint unchanged; 21 targeted tests passed. Learner walkthrough remains behind existing unpublished section/lesson gates.

- [x] Move all twenty resources to Course 4 Build a Working Prototype; Course 2 restored to two original instructions. Stored links aligned 20/20; 31 targeted tests passed; existing-admin browser verified both lessons. Sections and lessons remain unpublished.
