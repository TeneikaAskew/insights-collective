#!/usr/bin/env python3
# ABOUTME: Read-only release check as a real ordinary learner (or an unrelated instructor) on an exact commit:
# ABOUTME: proves the account's role, the served commit, and what that account sees at 1280 px and 390 px.
#
# Usage:
#   QA_ACCOUNT_EMAIL=... QA_ACCOUNT_PASSWORD=... python3 scripts/qa/learner-release-check.py \
#       --origin <preview or site origin> --expect-commit <40-char sha> --role student|instructor \
#       --expect held|released [--out <folder>] [--allow-uncommitted]
#
# It signs in, reads, and takes screenshots. It never enrolls, saves, publishes or changes a row.
# The save attempt it makes on instructor notes uses an impossible revision (-1) and an empty payload, so it cannot
# store anything even if a permission were wrong.
# Not covered here (still manual, see docs/lms/dottie-retest-checklist.md): enrolling, saving a reflection or
# checkpoint, quiz answer-key refusal on a released course, and the staff side of instructor notes.
import argparse, asyncio, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
VIEWPORTS = [("desktop-1280", 1280, 1800), ("phone-390", 390, 844)]


def env_value(name):
    if os.environ.get(name):
        return os.environ[name]
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if line.startswith(name + "="):
                return line.split("=", 1)[1].strip().strip('"')
    return None


def http(url, headers=None, body=None):
    request = urllib.request.Request(url, headers=headers or {}, data=json.dumps(body).encode() if body is not None else None)
    if body is not None:
        request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read().decode() or "null")
    except urllib.error.HTTPError as error:
        return error.code, None


class Report:
    def __init__(self):
        self.checks = []

    def record(self, name, ok, detail=""):
        self.checks.append({"check": name, "ok": bool(ok), "detail": str(detail)})
        print(f"{'PASS' if ok else 'FAIL'}  {name}{'  ' + str(detail) if detail else ''}")

    @property
    def failed(self):
        return [c for c in self.checks if not c["ok"]]


async def browser_checks(report, args, session, courses, out):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for label, width, height in VIEWPORTS:
            context = await browser.new_context(viewport={"width": width, "height": height})
            await context.add_init_script(f"window.localStorage.setItem('supabase.auth.token', {json.dumps(json.dumps(session))});")
            page = await context.new_page()

            async def no_sideways_scroll(where):
                sizes = await page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
                report.record(f"{label}: {where} fits the screen width", sizes[0] <= sizes[1], f"content {sizes[0]} px, screen {sizes[1]} px")

            try:
                await page.goto(f"{args.origin}/courses")
                await expect(page.get_by_role("heading", name="Courses", exact=True)).to_be_visible()
                await expect(page.get_by_text(args.ready_title).filter(visible=True).first).to_be_visible()
                report.record(f"{label}: catalog loads and lists a ready course", True, args.ready_title)
                for course in courses:
                    shown = await page.get_by_text(course["title"], exact=True).filter(visible=True).count()
                    want = 0 if args.expect == "held" else 1
                    report.record(f"{label}: catalog {'hides' if want == 0 else 'lists'} {course['key']}", (shown == 0) == (want == 0), f"{shown} visible")
                await no_sideways_scroll("catalog")
                await page.screenshot(path=str(out / f"{args.role}-{label}-catalog.png"), full_page=True)
            except Exception as error:  # noqa: BLE001 - reported with the page's own description
                report.record(f"{label}: catalog", False, f"{error}\n{await page.locator('body').aria_snapshot()}"[:3000])

            for course in courses:
                try:
                    await page.goto(f"{args.origin}/courses/{course['courseId']}")
                    if args.expect == "held":
                        await expect(page.get_by_text("Curriculum not available yet").filter(visible=True).first).to_be_visible()
                        offers = await page.get_by_role("button", name="Enroll for free").filter(visible=True).count()
                        report.record(f"{label}: {course['key']} direct link offers no enrollment", offers == 0, f"{offers} enroll buttons")
                    else:
                        await expect(page.get_by_role("button", name="Enroll for free").filter(visible=True).first).to_be_visible()
                        report.record(f"{label}: {course['key']} direct link offers enrollment", True)
                    await no_sideways_scroll(f"{course['key']} page")
                    await page.screenshot(path=str(out / f"{args.role}-{label}-{course['key']}.png"), full_page=True)
                except Exception as error:  # noqa: BLE001
                    report.record(f"{label}: {course['key']} direct link", False, f"{error}\n{await page.locator('body').aria_snapshot()}"[:3000])
            await context.close()
        await browser.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--origin", required=True)
    parser.add_argument("--expect-commit", required=True)
    parser.add_argument("--role", choices=["student", "instructor"], required=True)
    parser.add_argument("--expect", choices=["held", "released"], required=True)
    parser.add_argument("--ready-title", default="Introduction to Data Science")
    parser.add_argument("--out", default="/tmp/qa-learner-release")
    parser.add_argument("--allow-uncommitted", action="store_true")
    args = parser.parse_args()
    args.origin = args.origin.rstrip("/")
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    report = Report()

    api, anon = env_value("VITE_SUPABASE_URL"), env_value("VITE_SUPABASE_PUBLISHABLE_KEY")
    email, password = os.environ.get("QA_ACCOUNT_EMAIL"), os.environ.get("QA_ACCOUNT_PASSWORD")
    if not (api and anon and email and password):
        print("VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, QA_ACCOUNT_EMAIL and QA_ACCOUNT_PASSWORD are required.")
        sys.exit(2)
    courses = json.loads((ROOT / "docs/lms/release/activation-manifest.json").read_text())["courses"]
    ids = ",".join(c["courseId"] for c in courses)

    # 1. Exact commit.
    status, revision = http(f"{args.origin}/revision.json")
    revision = revision if isinstance(revision, dict) else {}
    same = status == 200 and revision.get("commit") == args.expect_commit
    clean = revision.get("dirty") is False or args.allow_uncommitted
    report.record("served commit is the expected one", same and clean, f"served {revision.get('commit')} dirty={revision.get('dirty')}, expected {args.expect_commit}")

    # 2. The account really has the role under test, and no staff tie to the courses.
    status, session = http(f"{api}/auth/v1/token?grant_type=password", {"apikey": anon}, {"email": email, "password": password})
    if status != 200 or not session:
        report.record("account signs in", False, f"status {status}")
        finish(report, args, out, revision)
    session.setdefault("expires_at", int(time.time()) + int(session.get("expires_in", 3600)))
    uid = session["user"]["id"]
    auth = {"apikey": anon, "Authorization": f"Bearer {session['access_token']}"}
    _, rows = http(f"{api}/rest/v1/user_roles?select=role&user_id=eq.{uid}", auth)
    roles = sorted({r["role"] for r in rows or []})
    wanted = ["student"] if args.role == "student" else ["instructor", "student"]
    report.record(f"account holds exactly the {args.role} role set", roles == wanted or (args.role == "instructor" and roles == ["instructor"]), f"stored roles {roles}")
    _, roster = http(f"{api}/rest/v1/course_instructors?select=course_id&user_id=eq.{uid}&course_id=in.({ids})", auth)
    report.record("account is not on the staff list of any of the six courses", roster == [], f"{len(roster or [])} rows")
    _, parents = http(f"{api}/rest/v1/courses?select=*&id=in.({ids})", auth)
    owned = [c["id"] for c in parents or [] if uid in [v for v in c.values() if isinstance(v, str)]]
    report.record("account owns none of the six courses", parents is not None and owned == [], f"owned {owned}")

    # 3. What the database lets this account read.
    _, sections = http(f"{api}/rest/v1/modules?select=id&course_id=in.({ids})", auth)
    _, lessons = http(f"{api}/rest/v1/content_items?select=id&course_id=in.({ids})", auth)
    if args.expect == "held":
        report.record("no section of the six courses is readable", sections == [], f"{len(sections or [])} rows" if sections is not None else "read failed")
        report.record("no lesson of the six courses is readable", lessons == [], f"{len(lessons or [])} rows" if lessons is not None else "read failed")
    else:
        report.record("released sections are readable", bool(sections), f"{len(sections or [])} rows")
    # 4. Instructor notes: this account is not course staff, so it gets no row and both functions refuse it.
    #    Before the notes storage exists the API answers "not found" (404); after it exists, an empty list and a refusal.
    status, rows = http(f"{api}/rest/v1/lesson_instructor_notes?select=lesson_id&course_id=in.({ids})", auth)
    report.record("no instructor note is readable from the table", status == 404 or (status == 200 and rows == []), f"status {status}, {len(rows or [])} rows")
    lesson = courses[0]["lessons"][0]["id"]
    target = {"p_course_id": courses[0]["courseId"], "p_lesson_id": lesson}
    status, body = http(f"{api}/rest/v1/rpc/read_lesson_instructor_notes", auth, target)
    report.record("reading instructor notes is refused", status in (401, 403, 404) and body is None, f"status {status}")
    status, body = http(f"{api}/rest/v1/rpc/save_lesson_instructor_notes", auth, {**target, "p_expected_revision": -1, "p_notes": {}})
    report.record("saving instructor notes is refused", status in (400, 401, 403, 404) and body is None, f"status {status}")
    status, rows = http(f"{api}/rest/v1/lesson_instructor_notes?select=lesson_id&course_id=in.({ids})", {"apikey": anon})
    report.record("signed-out visitors read no instructor note", status in (401, 403, 404) or (status == 200 and rows == []), f"status {status}")
    status, body = http(f"{api}/rest/v1/rpc/read_lesson_instructor_notes", {"apikey": anon}, target)
    report.record("signed-out reading of instructor notes is refused", status in (401, 403, 404) and body is None, f"status {status}")

    asyncio.run(browser_checks(report, args, session, courses, out))
    finish(report, args, out, revision)


def finish(report, args, out, revision):
    summary = {"origin": args.origin, "role": args.role, "expect": args.expect, "revision": revision,
               "viewports": [f"{w}x{h}" for _, w, h in VIEWPORTS], "passed": len(report.checks) - len(report.failed),
               "failed": len(report.failed), "checks": report.checks}
    (out / f"{args.role}-report.json").write_text(json.dumps(summary, indent=2))
    print(f"\n{summary['passed']} passed, {summary['failed']} failed. Report: {out / (args.role + '-report.json')}")
    sys.exit(1 if report.failed else 0)


if __name__ == "__main__":
    main()
