#!/usr/bin/env bash
# ABOUTME: Rehearses the generated course activation, rollback and seed SQL on a disposable loopback PostgreSQL.
# ABOUTME: Refuses any non-loopback connection string, so it can never reach the hosted project. Prints PASS/FAIL lines.
#
# Usage: scripts/release/rehearse-activation.sh postgresql://<user>@127.0.0.1:<port>/<empty database>
# It proves the SQL's own behavior (exact-ID scope, pre-state checks, atomicity, drift detection). It is not a
# substitute for the real-role checks on the hosted project listed in the runbook.
set -u
PGURL="${1:?loopback connection string required}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
node "$ROOT/scripts/local-db/assert-local-dsn.mjs" "$PGURL" >/dev/null || exit 2
psql() { command env -u PGHOST -u PGHOSTADDR -u PGSERVICE -u PGSERVICEFILE -u PGPORT -u PGPASSFILE psql -X -v ON_ERROR_STOP=1 "$@"; }
sql() { psql "$PGURL" -qAt -c "$1"; }
WORK="$(mktemp -d /tmp/ic-activation-rehearsal.XXXXXX)"
fails=0
pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; fails=$((fails + 1)); }
expect() { if [ "$2" = "$3" ]; then pass "$1"; else fail "$1 (expected '$3', got '$2')"; fi; }
# Runs a file; succeeds only if psql fails with a message containing $3.
refused() { local out; if out=$(psql "$PGURL" -q -f "$2" 2>&1); then fail "$1 (was not refused)"; elif echo "$out" | grep -q "$3"; then pass "$1"; else fail "$1 (refused for another reason: $(echo "$out" | head -1))"; fi; }
accepted() { local out; if out=$(psql "$PGURL" -q -f "$2" 2>&1); then pass "$1"; else fail "$1 ($(echo "$out" | head -1))"; fi; }
SHA=0123456789abcdef0123456789abcdef01234567
# Made-up owner identity and approval salt: the rehearsal never uses a real person's profile id.
OWNER=00000000-0000-4000-8000-0000000000f1
OTHER=00000000-0000-4000-8000-0000000000f2
SALT=$(printf 'ab%.0s' $(seq 32))
PREPARE="$ROOT/scripts/release/prepare-course-activation.mjs"
# Runs the protected command; succeeds only if it refuses with its own message.
tool_refused() { local out name="$1"; shift; if out=$("$@" 2>&1); then fail "$name (was not refused)"; elif echo "$out" | grep -q "^Refused: "; then pass "$name"; else fail "$name ($(echo "$out" | head -1))"; fi; }
fill() { sed -e "s/REPLACE_WITH_VERIFIED_SERVED_COMMIT/$SHA/" -e "s/REPLACE_WITH_QA_SIGNOFF_REFERENCE/rehearsal sign-off/" -e "s/REPLACE_WITH_REASON/rehearsal rollback/" "$1" > "$2"; }
state() { sql "select md5(string_agg(md5(to_jsonb(t)::text), ',' order by t.id)) from $1 t where $2"; }

psql "$PGURL" -q -f "$ROOT/scripts/release/rehearsal/schema.sql" >/dev/null || { echo "FAIL schema"; exit 1; }

# Fixture: the six approved courses with the manifest's ids and titles (placeholder lesson content, made-up owner),
# held exactly as on the hosted project (published parent, unpublished section and lessons), plus a published Game Lab.
node -e '
const m = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
const q = (s) => "\x27" + String(s).split("\x27").join("\x27\x27") + "\x27";
const out = [];
for (const c of m.courses) {
  out.push(`INSERT INTO public.courses (id, title, instructor_id, published, status) VALUES (${q(c.courseId)}, ${q(c.title)}, ${q(process.argv[2])}, true, ${q("published")});`);
  out.push(`INSERT INTO public.course_instructors (course_id, user_id, role) VALUES (${q(c.courseId)}, ${q(process.argv[2])}, ${q("instructor")});`);
  out.push(`INSERT INTO public.modules (id, course_id, title, description, week, position, published) VALUES (${q(c.moduleId)}, ${q(c.courseId)}, ${q(c.moduleTitle)}, ${q("section")}, 1, 0, false);`);
  for (const l of c.lessons) out.push(`INSERT INTO public.content_items (id, course_id, module_id, type, title, position, published, settings) VALUES (${q(l.id)}, ${q(c.courseId)}, ${q(c.moduleId)}, ${q("page")}, ${q(l.title)}, ${l.position}, false, ${q(JSON.stringify({ guidedLesson: { rehearsal: l.id } }))}::jsonb);`);
}
console.log(out.join("\n"));' "$ROOT/docs/lms/release/activation-manifest.json" "$OWNER" > "$WORK/fixture.sql"
psql "$PGURL" -q -f "$WORK/fixture.sql" >/dev/null || { echo "FAIL fixture"; exit 1; }
GAME=a17e0000-0000-4000-8000-000000000045
C1=a1e55000-0000-4000-8000-0000000000c1; M1=a1e55000-0000-4000-8000-00000000c1a1; L1=a1e55000-0000-4000-8000-00000000c101
C2=a1e55000-0000-4000-8000-0000000000c2

# Local manifest from the same read-only readback the real manifest uses, committed to the made-up owner through a
# local approval record, then the same emitter and the same protected command the real activation uses.
node -e '
const fs = require("fs"), crypto = require("crypto");
const m = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
m.ownerApproval.commitment = crypto.createHash("sha256").update(process.argv[3] + ":" + process.argv[4]).digest("hex");
fs.writeFileSync(process.argv[2], JSON.stringify(m));
fs.writeFileSync(process.argv[5], JSON.stringify({ approvedOwnerProfileId: process.argv[4], commitmentSalt: process.argv[3] }), { mode: 0o600 });' "$ROOT/docs/lms/release/activation-manifest.json" "$WORK/manifest.json" "$SALT" "$OWNER" "$WORK/approval.json"
emit() { rm -rf "$WORK/sql" "$WORK/run"; sql "$(grep -v '^--' "$ROOT/scripts/release/activation-manifest-readback.sql")" > "$WORK/courses.json"; node -e '
const fs = require("fs");
const m = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
m.courses = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
fs.writeFileSync(process.argv[1], JSON.stringify(m));' "$WORK/manifest.json" "$WORK/courses.json"; node "$ROOT/scripts/release/emit-course-activation-sql.mjs" --manifest "$WORK/manifest.json" --out "$WORK/sql" >/dev/null
  node "$PREPARE" approve --manifest "$WORK/manifest.json" --approval "$WORK/approval.json" >/dev/null || { echo "FAIL approval"; exit 1; }
  for key in course-1 course-2 course-3 course-5 hbcu-horizons course-4; do node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/sql" --approval "$WORK/approval.json" --course "$key" --out "$WORK/run" >/dev/null || { echo "FAIL prepare $key"; exit 1; }; done
  fill "$WORK/run/01-course-1-activate.run.sql" "$WORK/a1.sql"; fill "$WORK/sql/01-course-1-rollback.sql" "$WORK/r1.sql"; }
emit

# --- Seed ordering (runs before the readiness rule exists, then again after) -------------------------------
bun "$ROOT/scripts/emit-ai-game-lab-seed.ts" > "$WORK/game-seed.sql"
accepted "seed: Game Lab seed runs on an empty database" "$WORK/game-seed.sql"
expect "seed: a fresh Game Lab parent stays a draft until it has an instructor" "$(sql "select published::text||'/'||status from courses where id='$GAME'")" "false/draft"

refused "gate: activation is refused while readiness enforcement is not live" "$WORK/a1.sql" "readiness enforcement is not live"
accepted "readiness proposal applies" "$ROOT/docs/lms/proposals/course-readiness-enforcement.sql"

refused "seed: publishing an empty parent first is refused by the readiness rule" <(echo "insert into courses (id,title,instructor_id,published,status) values (gen_random_uuid(),'x',gen_random_uuid(),true,'published')") "Publish at least one lesson"
sql "delete from content_items where course_id='$GAME'; delete from modules where course_id='$GAME'; delete from courses where id='$GAME'" >/dev/null
accepted "seed: Game Lab seed runs with the readiness rule live" "$WORK/game-seed.sql"
expect "seed: parent is a draft, children published" "$(sql "select c.published::text||'/'||(select count(*) from content_items ci join modules m on m.id=ci.module_id where ci.course_id=c.id and ci.published and m.published) from courses c where c.id='$GAME'")" "false/5"
sql "update courses set instructor_id='$OWNER' where id='$GAME'" >/dev/null
accepted "seed: rerun after an instructor is assigned" "$WORK/game-seed.sql"
expect "seed: parent publishes last, once ready" "$(sql "select published::text||'/'||status from courses where id='$GAME'")" "true/published"
sql "update modules set published=false where course_id='$GAME'" >/dev/null
accepted "seed: rerun on an existing course" "$WORK/game-seed.sql"
expect "seed: a rerun never changes stored publication flags" "$(sql "select (select published from courses where id='$GAME')::text||'/'||(select published from modules where course_id='$GAME')::text")" "true/false"
sql "update modules set published=true where course_id='$GAME'" >/dev/null
GAME_BEFORE="$(state courses "t.id='$GAME'")$(state modules "t.course_id='$GAME'")$(state content_items "t.course_id='$GAME'")"
C2_BEFORE="$(state modules "t.course_id='$C2'")$(state content_items "t.course_id='$C2'")"
PARENTS_BEFORE="$(state courses "t.id::text like 'a1e55000-%'")"

# --- Activation refusals: nothing may change ---------------------------------------------------------------
C1_HELD="$(state modules "t.course_id='$C1'")$(state content_items "t.course_id='$C1'")"
unchanged() { expect "$1" "$(state modules "t.course_id='$C1'")$(state content_items "t.course_id='$C1'")" "$C1_HELD"; }
refused "gate: unfilled served-commit placeholder is refused" "$WORK/run/01-course-1-activate.run.sql" "v_served_release"
sed "s/REPLACE_WITH_VERIFIED_SERVED_COMMIT/$SHA/" "$WORK/run/01-course-1-activate.run.sql" > "$WORK/a1-noqa.sql"
refused "gate: unfilled independent-QA placeholder is refused" "$WORK/a1-noqa.sql" "v_independent_qa"
sql "insert into content_items (id,course_id,module_id,type,title,position,published) values ('00000000-0000-4000-8000-00000000dead','$C1','$M1','page','stray',9,false)" >/dev/null
refused "pre-state: an extra lesson outside the approved list is refused" "$WORK/a1.sql" "outside the approved list"
sql "delete from content_items where id='00000000-0000-4000-8000-00000000dead'" >/dev/null
sql "begin; alter table content_items disable trigger update_content_items_updated_at; update content_items set settings='{\"guidedLesson\":{\"edited\":true}}' where id='$L1'; alter table content_items enable trigger update_content_items_updated_at; commit" >/dev/null
refused "pre-state: changed lesson content with an unchanged timestamp is refused" "$WORK/a1.sql" "differ from the approved pre-state"
emit
sql "update content_items set title=title where id='$L1'" >/dev/null
refused "pre-state: a lesson written to after the manifest was captured is refused" "$WORK/a1.sql" "differ from the approved pre-state"
emit
C1_HELD="$(state modules "t.course_id='$C1'")$(state content_items "t.course_id='$C1'")"
sql "update courses set instructor_id=null where id='$C1'" >/dev/null
refused "pre-state: a parent without the approved owner is refused" "$WORK/a1.sql" "approved state"
sql "update courses set instructor_id='$OTHER' where id='$C1'" >/dev/null
refused "owner: a parent owned by someone other than the approved owner is refused" "$WORK/a1.sql" "approved state"
sql "update courses set instructor_id='$OWNER' where id='$C1'; delete from course_instructors where course_id='$C1'" >/dev/null
refused "owner: an approved owner who is not on the course roster is refused" "$WORK/a1.sql" "not on the course roster"
sql "insert into course_instructors (course_id,user_id,role) values ('$C1','$OWNER','teaching_assistant')" >/dev/null
refused "owner: a roster entry without the instructor role is refused" "$WORK/a1.sql" "not on the course roster"
sql "update course_instructors set role='instructor' where course_id='$C1'" >/dev/null
unchanged "owner: the ownership refusals changed no section or lesson"

# --- Owner identity is supplied at run time and fails closed ------------------------------------------------
fill "$WORK/sql/01-course-1-activate.sql" "$WORK/a1-public.sql"
refused "identity: the public file run without a supplied identity is refused" "$WORK/a1-public.sql" "not supplied or is malformed"
sed "s/'$OWNER'/'not-a-profile-id'/" "$WORK/a1.sql" > "$WORK/a1-malformed.sql"
refused "identity: a malformed identity is refused" "$WORK/a1-malformed.sql" "not supplied or is malformed"
sed "s/'$OWNER'/''/" "$WORK/a1.sql" > "$WORK/a1-empty.sql"
refused "identity: an empty identity is refused" "$WORK/a1-empty.sql" "not supplied or is malformed"
grep -v "^SELECT set_config('gai_release.owner_approval_salt'" "$WORK/a1.sql" > "$WORK/a1-nosalt.sql"
refused "identity: a missing approval salt is refused" "$WORK/a1-nosalt.sql" "salt was not supplied"
sed "s/'$OWNER'/'$OTHER'/" "$WORK/a1.sql" > "$WORK/a1-other.sql"
refused "identity: a well-formed identity the approval record does not commit to is refused" "$WORK/a1-other.sql" "conflicts with the private approval record"
sql "update courses set instructor_id='$OTHER' where id='$C1'; update course_instructors set user_id='$OTHER' where course_id='$C1'" >/dev/null
refused "identity: an unapproved identity is refused even when it owns the course and is on its roster" "$WORK/a1-other.sql" "conflicts with the private approval record"
sql "update courses set instructor_id='$OWNER' where id='$C1'; update course_instructors set user_id='$OWNER' where course_id='$C1'" >/dev/null
sed "s/'$SALT'/'$(printf 'cd%.0s' $(seq 32))'/" "$WORK/a1.sql" > "$WORK/a1-salt.sql"
refused "identity: the right identity with the wrong salt is refused" "$WORK/a1-salt.sql" "conflicts with the private approval record"
expect "identity: no refusal message or generated public file names the supplied identity" "$(cat "$WORK"/sql/*.sql | grep -c -e "$OWNER" -e "$SALT")" "0"
unchanged "identity: the identity refusals changed no section or lesson"
node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync(process.argv[1]));a.approvedOwnerProfileId=process.argv[3];fs.writeFileSync(process.argv[2],JSON.stringify(a),{mode:0o600});' "$WORK/approval.json" "$WORK/approval-other.json" "$OTHER"
tool_refused "command: an approval record naming a different identity is refused" node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/sql" --approval "$WORK/approval-other.json" --course course-1 --out "$WORK/x"
node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync(process.argv[1]));a.manifestSha256="0".repeat(64);fs.writeFileSync(process.argv[2],JSON.stringify(a),{mode:0o600});' "$WORK/approval.json" "$WORK/approval-stale.json"
tool_refused "command: an approval record issued for a different manifest is refused" node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/sql" --approval "$WORK/approval-stale.json" --course course-1 --out "$WORK/x"
tool_refused "command: a missing approval record is refused" node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/sql" --approval "$WORK/none.json" --course course-1 --out "$WORK/x"
expect "command: the approval record and every runnable file are owner-only" "$(stat -c %a "$WORK/approval.json" "$WORK/run" "$WORK"/run/*.run.sql | sort -u | tr '\n' ' ')" "600 700 "
tool_refused "command: writing the runnable file inside the repository is refused" node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/sql" --approval "$WORK/approval.json" --course course-1 --out "$ROOT/docs/lms/release/activation"
sed 's/v_course constant uuid/v_course  constant uuid/' "$WORK/sql/01-course-1-activate.sql" > "$WORK/edited-sql-01.sql"; mkdir -p "$WORK/edited"; cp "$WORK"/sql/*.sql "$WORK/edited/"; cp "$WORK/edited-sql-01.sql" "$WORK/edited/01-course-1-activate.sql"
tool_refused "command: a public activation file that differs from what the manifest generates is refused" node "$PREPARE" prepare --manifest "$WORK/manifest.json" --sql "$WORK/edited" --approval "$WORK/approval.json" --course course-1 --out "$WORK/x"
sql "insert into enrollments (id,user_id,course_id) values ('00000000-0000-4000-8000-0000000000e1',gen_random_uuid(),'$C1')" >/dev/null 2>&1 \
  && fail "readiness: enrollment into a held course should be refused" || pass "readiness: enrollment into a held course is refused"
sql "begin; alter table enrollments disable trigger enforce_enrollment_readiness; insert into enrollments (id,user_id,course_id) values ('00000000-0000-4000-8000-0000000000e1',gen_random_uuid(),'$C1'); alter table enrollments enable trigger enforce_enrollment_readiness; commit" >/dev/null
refused "pre-state: an existing enrollment in a held course is refused" "$WORK/a1.sql" "Enrollments already exist"
sql "delete from enrollments where course_id='$C1'" >/dev/null
C1_HELD="$(state modules "t.course_id='$C1'")$(state content_items "t.course_id='$C1'")"

# --- Activation ---------------------------------------------------------------------------------------------
accepted "activation: course 1 activates" "$WORK/a1.sql"
expect "activation: exactly 6 lessons and 1 section published" "$(sql "select (select count(*) from content_items where course_id='$C1' and published)||'/'||(select count(*) from modules where course_id='$C1' and published)")" "6/1"
expect "activation: the audit snapshot records the approval commitment, never the identity" "$(sql "select (new_values->>'owner_approval_commitment' ~ '^[0-9a-f]{64}\$')::text||'/'||(position('$OWNER' in (old_values::text||new_values::text)))::text from audit_logs where action='gai_course_activation' and record_id='$C1'")" "true/0"
expect "activation: one audit snapshot with pre and post state" "$(sql "select count(*)||'/'||min(jsonb_array_length(old_values->'lessons'))||'/'||min(new_values->>'served_release') from audit_logs where action='gai_course_activation' and record_id='$C1'")" "1/6/$SHA"
expect "scope: the other approved courses are untouched" "$(state modules "t.course_id='$C2'")$(state content_items "t.course_id='$C2'")" "$C2_BEFORE"
expect "scope: Game Lab is untouched" "$(state courses "t.id='$GAME'")$(state modules "t.course_id='$GAME'")$(state content_items "t.course_id='$GAME'")" "$GAME_BEFORE"
expect "scope: no course parent row changed" "$(state courses "t.id::text like 'a1e55000-%'")" "$PARENTS_BEFORE"
refused "activation: a second run is refused" "$WORK/a1.sql" "pre-state"
sql "insert into enrollments (id,user_id,course_id) values ('00000000-0000-4000-8000-0000000000e2','00000000-0000-4000-8000-00000000aaaa','$C1')" >/dev/null && pass "readiness: a learner can enroll once the course is active" || fail "readiness: enrollment after activation"
sql "insert into content_item_progressions (user_id,content_item_id,workflow_state) values ('00000000-0000-4000-8000-00000000aaaa','$L1','completed')" >/dev/null
LEARNER="$(state enrollments "t.course_id='$C1'")$(state content_item_progressions "true")"

# --- Immediate rollback --------------------------------------------------------------------------------------
refused "rollback: unfilled reason is refused" "$WORK/sql/01-course-1-rollback.sql" "v_reason"
accepted "rollback: strict rollback with no intervening writes" "$WORK/r1.sql"
expect "rollback: the 7 flags are back to their recorded values" "$(sql "select (select count(*) from content_items where course_id='$C1' and published)||'/'||(select count(*) from modules where course_id='$C1' and published)")" "0/0"
expect "rollback: enrollment and progress rows are kept unchanged" "$(state enrollments "t.course_id='$C1'")$(state content_item_progressions "true")" "$LEARNER"
expect "rollback: audit row records what was kept" "$(sql "select new_values->>'mode'||'/'||(new_values->>'enrollments_kept')||'/'||(new_values->>'lesson_progress_rows_kept') from audit_logs where action='gai_course_activation_rollback' and record_id='$C1'")" "strict/1/1"
refused "rollback: nothing left to roll back" "$WORK/r1.sql" "No activation"
refused "activation: a stale manifest is refused after a rollback" "$WORK/a1.sql" "pre-state"
sql "delete from content_item_progressions; delete from enrollments where course_id='$C1'" >/dev/null

# --- Delayed rollback with an intervening legitimate edit --------------------------------------------------
emit
accepted "activation: course 1 activates again from a refreshed manifest" "$WORK/a1.sql"
sql "update content_items set title='Instructor fixed a typo' where id='$L1'" >/dev/null
EDITED="$(state content_items "t.course_id='$C1'")"
refused "delayed rollback: strict mode stops on an intervening edit" "$WORK/r1.sql" "written to after activation"
expect "delayed rollback: the refusal changed nothing" "$(state content_items "t.course_id='$C1'")/$(sql "select published from modules where id='$M1'")" "$EDITED/t"
sed "s/v_mode text := 'strict'/v_mode text := 'hide_section_only'/" "$WORK/r1.sql" > "$WORK/r1-hide.sql"
accepted "delayed rollback: hide_section_only runs" "$WORK/r1-hide.sql"
expect "delayed rollback: section hidden, lesson rows and the edit left exactly as they were" "$(state content_items "t.course_id='$C1'")/$(sql "select published from modules where id='$M1'")" "$EDITED/f"
expect "delayed rollback: the drifted lesson is recorded" "$(sql "select new_values->'drifted_lessons'->>0 from audit_logs where action='gai_course_activation_rollback' and new_values->>'mode'='hide_section_only'")" "$L1"
expect "delayed rollback: learners can no longer be served the course" "$(sql "select public.course_has_deliverable_lesson('$C1')")" "f"
expect "scope: Game Lab is still untouched" "$(state courses "t.id='$GAME'")$(state modules "t.course_id='$GAME'")$(state content_items "t.course_id='$GAME'")" "$GAME_BEFORE"

# --- Every generated file parses and activates on the fixture ----------------------------------------------
sql "update modules set published=true where id='$M1'; update content_items set published=false where course_id='$C1'; update modules set published=false where id='$M1'" >/dev/null
emit
for f in "$WORK"/run/*-activate.run.sql; do fill "$f" "$WORK/run.sql"; accepted "all courses: $(basename "$f")" "$WORK/run.sql"; done
expect "all courses: 37 lessons and 6 sections published, Game Lab aside" "$(sql "select (select count(*) from content_items where course_id::text like 'a1e55000-%' and published)||'/'||(select count(*) from modules where course_id::text like 'a1e55000-%' and published)")" "37/6"
for f in "$WORK"/sql/*-rollback.sql; do fill "$f" "$WORK/run.sql"; accepted "all courses: $(basename "$f")" "$WORK/run.sql"; done
expect "all courses: everything held again" "$(sql "select (select count(*) from content_items where course_id::text like 'a1e55000-%' and published)||'/'||(select count(*) from modules where course_id::text like 'a1e55000-%' and published)")" "0/0"

echo "rehearsal: $fails failure(s)"
[ "$fails" -eq 0 ]
