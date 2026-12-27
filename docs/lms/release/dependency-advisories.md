<!-- ABOUTME: Dependency advisories behind the repository's dependency scan: what was patched in this draft, what is left, and why. -->
<!-- ABOUTME: Measured with `npm audit` (the CI gate's tool, package-lock.json) and the bun.lock scan on 2026-12-16; nothing is waived. -->
# Dependency advisories (security gate)

`security.yml` fails "Dependency Vulnerability Scan" on any high or critical advisory in **production** dependencies (`npm audit --omit=dev`, judged by `scripts/ci/check-npm-audit.mjs`). The full audit, including build-only packages, is uploaded for visibility and does not fail the job. The gate is red on `main` and on PR #219 because `main` still has the versions in the "before" column; PR #219 changes no dependency.

## Result on this draft

| Audit | Before (`33ca6a13`) | After |
|---|---|---|
| Production (`--omit=dev`) | 3 high, 3 moderate | **0** |
| Full (with build-only packages) | 2 critical, 6 high, 15 moderate | 0 critical, 0 high, 2 moderate |
| Gate script on the production report | exit 1 | exit 0 |

Both lockfiles carry the same fixes: `package-lock.json` (what CI installs and audits) and `bun.lock` (what the preview installs). No `npm audit fix --force`, no `overrides`/`resolutions`, no change to the gate.

## Production packages (ship to visitors)

| Package | Before | After | Severity closed | How |
|---|---|---|---|---|
| `dompurify` (direct, and under `jspdf`) | 3.4.17 | 3.5.0 | high + moderate (template-expression bypass with `SAFE_FOR_TEMPLATES`) | floor raised to `^3.5.0`, same major |
| `ws` (under `@supabase/supabase-js`) | below 8.23.0 | 8.23.x | high (memory exhaustion through pong responses) | lockfile refresh inside the declared range |
| `fflate` (under `jspdf`) | 0.8.2 | 0.8.4 | moderate (ZIP64 infinite loop) | lockfile refresh |
| `semver` (under `react-pdf`) | 7.8.5 | 7.8.6 | moderate (ReDoS in range parsing) | lockfile refresh |
| `react-router-dom` / `react-router` | 6.30.4 | 7.18.5 | high (ReDoS in `matchPath`/`matchRoutes`) + 4 moderate (three open redirects, SSR hydration injection) | major version, see below |

### React Router 6 → 7 (the one major change, its own commit)

No 6.x release fixes the high advisory (affected range `>=6.0.0 <7.18.3`), and 7.18.3–7.18.4 carry two further highs, so 7.18.5 is the lowest version that passes the gate. Why this is a narrow change here:
- The application was already running with both v7 behaviours switched on (`v7_startTransition`, `v7_relativeSplatPath`), as "step one" of this upgrade recorded in `src/App.tsx`. Version 7 makes them built in.
- Routing is declarative only (`BrowserRouter`, `Routes`): no data router, loaders, actions or server rendering, which is where version 7's other changes are.
- Code change: the `future` prop removed from the router in `src/App.tsx` and from three test routers. Nothing else needed changing; all imports stay on `react-router-dom`.

It is a separate commit, so it can be reverted alone, which puts the production audit back to 1 high and 1 moderate (both React Router) with everything else still patched.

## Build-only packages (never shipped to visitors)

| Package | Before | After | Severity closed |
|---|---|---|---|
| `vite` | 8.1.5 | 8.1.7 (lowest patched) | critical (development-server and editor-launch advisories) |
| `vitest`, `@vitest/ui`, `@vitest/coverage-v8`, `@vitest/mocker` | 4.1.10 | 4.1.12 | moderate |
| `cross-spawn` | 7.0.6 | 7.1.2 | critical (Windows command injection) |
| `js-yaml`, `brace-expansion`, `browserslist` | — | 4.3.3, 1.1.22 / 5.1.x, 4.29.6 | high |
| `typescript-eslint` and its parts, `minimatch`, `@humanfs/node` | 8.35.0 … | 8.76.0, 11.0.13, 0.16.8 | moderate |

## Remaining advisories (exact)

| Package | Severity | Scope | Advisory | Why it is still open |
|---|---|---|---|---|
| `postcss-selector-parser` 6.0.10 / 6.1.2 | moderate | build-only | Quadratic or recursive selector parsing (CPU exhaustion), fixed in 6.1.5 | The copies are pinned by `tailwindcss` 3, `postcss-nested` and `@tailwindcss/typography`, whose ranges exclude 6.1.5 |
| `@tailwindcss/typography` 0.5.x | moderate | build-only | Listed only because it depends on the package above | npm's offered "fix" is a downgrade to 0.5.4 (a breaking change); not taken |

Both parse this project's own stylesheets at build time, are below the gate's threshold and are not in the production audit. They close with a Tailwind upgrade, which is separate work.

## Verification on the patched tree

- Type check: clean. Build: succeeds. Unit suite: 3,674 passed, 18 failed, 5 skipped, identical to before the change (the same 18 sandbox-bound tests).
- Lint: 1 error, `no-control-regex` in `src/utils/csv.ts`, present before this change and the subject of open PR #217; no error from the linter update.
- Running preview on React Router 7.18.5: catalog, card navigation and back, legacy `/course/:id/*` redirect, signed-out redirect to sign-in with return path, not-found page, no page errors; ordinary-learner release check 47 of 47 at 1280 px and 390 px.

Not verified here: the repository's Playwright end-to-end suite and the GitHub jobs on this tree. A major router version deserves that run before merge.
