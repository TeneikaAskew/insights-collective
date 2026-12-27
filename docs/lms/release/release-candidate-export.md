<!-- ABOUTME: Why the release-candidate PR is built from a history-free export instead of the draft branch, -->
<!-- ABOUTME: and the exact steps to turn the export into a draft GitHub PR whose tree can be verified. -->

# Release-candidate export (2026-12-17)

## Why no PR was opened from the Lovable draft

`TeneikaAskew/insights-collective` is a **public** repository. The Lovable PR tool pushes the draft's branch
with all of its commits. A scan of every file version in those commits (not only the final tree) found
staff-only material that was removed from the tree later but is still in the history:

| File (in earlier commits only) | What it holds |
|---|---|
| `src/data/courseTemplates/imported/authoritative/instructor_review.md` | personal Gemini chat links, personal cloud-console links, 26 staff-note passages |
| `src/data/courseTemplates/imported/authoritative/remaining_courses_content.json` | the same links, 27 staff-note passages |
| `src/data/courseTemplates/imported/instructor_full_lessons.md` | HBCU instructor guide, 16 staff-note passages (was still in the tree until this commit; now in private Files) |
| `src/assets/guided-labs/gae/course2_lesson12_slide47_2.jpg.asset.json` | pointer to the unredacted slide 47 picture (hosted object already removed) |

History cannot be rewritten from inside the draft (the platform allows add, commit, rm, mv and restore only), so pushing the
branch would publish those commits permanently. The GitHub connection is not the obstacle. For the same reason **this draft
must not be accepted into the main project while the repository is public**: accepting pushes the same commits to `main`.
The release goes through the squashed PR below.

## What the export is

`node scripts/release/export-release-candidate.mjs --base <main commit> --out <folder> --identities <private identities json> --notes <private notes json>`

- one patch from the base commit on `main` to the draft's committed tree (no history, no intermediate versions);
- a source archive of the same tree;
- a manifest: base, source commit, **tree hash**, and for each changed file its status, mode and blob id;
- checksums.

It refuses to write anything when a staff-only file name is tracked, when a personal link or key-shaped string is present,
or when a staff-note passage appears anywhere except as the learner wording a note quotes.
It also reads every line the patch adds to the base commit and refuses on a project token literal, a QA account address, the
hosted project address, a draft preview address, a draft branch or draft id, a signed link, or a withheld record ID (matched
by sha256, so the IDs are not written here).
It refuses to run without the private identities list, and refuses any added line that holds a listed person's profile id,
id fragment or name, or that hard-codes an owner identity in a manifest or activation statement.

## What is withheld from the public tree

`docs/lms/release/public-export-exclusions.json` lists it, and the export copies that list into the manifest:

- four one-off QA utilities removed from the source (they were bound to the hosted project and QA accounts, and three could
  write or delete);
- docs and tools reworded so they hold no QA account name, private fixture record ID, draft preview link or raw request;
- the approved owner's identity: activation takes it at run time from a private approval record and checks it against a
  salted commitment, so no public file links a person to the six courses;
- what stays on purpose, with the reason (the exact-ID activation manifest without any person identity, the two required release tools, the local-demo
  token in two tests, hosted picture pointers).

The originals are kept unchanged in private Files and were compared blob for blob with the commit they came from before
anything was removed. A removed utility is never run from the archive without the owner's go-ahead.
The draft already contains everything on `main` up to the base commit (the newest `main` commit was brought in file by
file), so the patch reverts nothing on `main`.

## Turning it into the draft PR (anyone with repository write access)

```bash
git fetch origin && git switch -c release/google-ai-essentials-rc <base from the manifest>
git apply --index --whitespace=nowarn release-candidate-<sha>.patch
test "$(git write-tree)" = "<tree from the manifest>" && echo "tree matches the draft exactly"
git commit -m "Google AI Essentials release candidate (Lovable draft <source commit>)"
git push -u origin release/google-ai-essentials-rc
gh pr create --draft --base main --title "Google AI Essentials release candidate" --body "Tree <tree>; source draft commit <source commit>. Do not merge before the release gates."
```

The tree comparison is the proof that CI ran on the exact application. `e2e.yml` is manual-dispatch only; dispatch it on the
PR branch. CI results from PR #219 (two SQL files) or PR #221 (dependency updates) do not cover this tree.
Through the GitHub API without a checkout: create each `changed` entry from the archive, delete entries with status `D`,
and compare each resulting blob id with the manifest.

## Other findings from the pre-commit review

- Workflows: this draft changes no workflow file. `pr-checks.yml`, `test.yml` and `security.yml` run on pull requests to
  `main`; `e2e.yml`, `db-migrate.yml` are manual; none uses `pull_request_target`. The database connection secret is read
  only by the manual migration workflow.
- No `.env`, key file, service-role token or private key is tracked. The only token-shaped strings are the public browser
  key in the e2e helpers, already on `main`.
- Media: lesson pictures and the slide 94 recording are hosted assets referenced by small pointer files; no video or large
  binary is added to the repository.
