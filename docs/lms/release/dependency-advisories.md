<!-- ABOUTME: Production dependency advisories that fail the repository's dependency scan, with what each needs to close. -->
<!-- ABOUTME: Recorded from `npm audit --omit=dev` on the draft's lockfile on 2026-12-16; nothing here is waived or marked green. -->
# Production dependency advisories (security gate: not green)

`security.yml` fails the "Dependency Vulnerability Scan" job on any high or critical advisory in production dependencies. It fails on PR #219 and on `main`; the PR adds two SQL files and no dependency, so it did not introduce them. The same audit on this draft's lockfile: 3 high, 3 moderate, 0 critical.

| Package | Installed | Severity | Advisory | Closes with | In range? |
|---|---|---|---|---|---|
| `dompurify` (direct; also under `jspdf`) | 3.4.17 | high | Template-expression bypass when sanitized output is reparsed (`SAFE_FOR_TEMPLATES`) | 3.5.0 or later | Yes (`^3.2.2`) |
| `ws` (under `@supabase/supabase-js`) | below 8.23.0 | high | Memory exhaustion through automatic pong responses | 8.23.0 | Yes, lockfile refresh |
| `react-router` (under `react-router-dom` 6.30.4) | 6.30.4 | high | ReDoS in `matchPath`/`matchRoutes`; open redirects; SSR hydration injection | 7.18.3 | No: every 6.x release is in the affected range |
| `react-router-dom` | 6.30.4 | moderate | Open redirect leading to XSS | above 6.30.5 | Yes (6.30.6) |
| `fflate` (under `jspdf`) | 0.8.0–0.8.2 | moderate | Infinite loop on malformed ZIP64 | 0.8.3 | Yes, lockfile refresh |
| `semver` (under `react-pdf`) | below 7.8.6 | moderate | ReDoS in range parsing | 7.8.6 | Yes, lockfile refresh |

What this means for the gate:
- Two of the three highs (`dompurify`, `ws`) and all three moderates close with in-range updates of `package.json`/`package-lock.json`/`bun.lock`. That belongs in its own small PR against `main`, so the dependency change is reviewed and tested on its own and the course release stays limited to course changes. It was not made in this draft.
- The `react-router` high cannot close on version 6. It needs the move to React Router 7, which changes the router package for the whole application: a separate, owner-approved piece of work with its own regression run. Until then the scan stays red unless the owner records an explicit, time-limited acceptance for that advisory.
- Exposure notes for that decision (not a waiver): the application is a browser-only single-page app with no server rendering, so the SSR hydration advisory has no server path here; `ws` is the Node WebSocket client and browsers use their own; `SAFE_FOR_TEMPLATES` is a DOMPurify option that no file under `src/` sets. Each of these should be confirmed by the reviewer of the dependency PR rather than taken from this note.

Owner decision needed: approve the in-range dependency PR against `main`, and either schedule the React Router 7 migration before release or record a dated acceptance of that one advisory.
