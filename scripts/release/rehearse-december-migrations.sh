#!/usr/bin/env bash
# ABOUTME: Rehearses the two December migrations (course readiness, private instructor notes) on a disposable loopback
# ABOUTME: PostgreSQL, applied the way db-migrate.yml applies them, then runs role-by-role permission and conflict checks.
#
# Usage: scripts/release/rehearse-december-migrations.sh postgresql://<user>@127.0.0.1:<port>/<empty database> [migrations dir]
# The optional directory holds the PR's files (20261216050000_*.sql, 20261216050100_*.sql); without it the reference
# copies in docs/lms/proposals are used. Refuses any non-loopback connection string. It proves what the SQL does on a
# stand-in schema; the real-role checks on the hosted project in the runbook still have to be run after the real apply.
set -u
PGURL="${1:?loopback connection string required}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DIR="${2:-}"
node "$ROOT/scripts/local-db/assert-local-dsn.mjs" "$PGURL" >/dev/null || exit 2
psql() { command env -u PGHOST -u PGHOSTADDR -u PGSERVICE -u PGSERVICEFILE -u PGPORT -u PGPASSFILE -u PGUSER -u PGPASSWORD -u PGDATABASE psql -X "$@"; }
sql() { psql "$PGURL" -v ON_ERROR_STOP=1 -qAt -c "$1"; }
WORK="$(mktemp -d /tmp/ic-december-rehearsal.XXXXXX)"
fails=0
pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; fails=$((fails + 1)); }
expect() { if [ "$2" = "$3" ]; then pass "$1"; else fail "$1 (expected '$3', got '$2')"; fi; }
state() { sql "select coalesce(md5(string_agg(md5(to_jsonb(t)::text), ',' order by md5(to_jsonb(t)::text))), 'empty') from $1 t"; }
# as <role> <user id or ''> <sql>: runs one statement as a browser role with that signed-in user.
as() { psql "$PGURL" -v ON_ERROR_STOP=1 -qAt -c "set role $1" -c "select set_config('request.jwt.claim.sub', '$2', false)" -c "$3" 2>&1 | sed '1{/^[0-9a-f-]*$/d}'; }
denied() { local out; out=$(as "$2" "$3" "$4"); if echo "$out" | grep -q "$5"; then pass "$1"; else fail "$1 (got: $(echo "$out" | head -1 | cut -c1-120))"; fi; }
allowed() { local out; out=$(as "$2" "$3" "$4"); if echo "$out" | grep -qi 'error'; then fail "$1 ($(echo "$out" | head -1 | cut -c1-120))"; else pass "$1"; fi; }

READY="$ROOT/docs/lms/proposals/course-readiness-enforcement.sql"; NOTES="$ROOT/docs/lms/proposals/lesson-instructor-notes.sql"
V_READY=20261216050000; V_NOTES=20261216050100
if [ -n "$DIR" ]; then
  READY="$(ls -1 "$DIR"/${V_READY}_*.sql | head -1)"; NOTES="$(ls -1 "$DIR"/${V_NOTES}_*.sql | head -1)"
  cmp -s "$READY" "$ROOT/docs/lms/proposals/course-readiness-enforcement.sql" && pass "source: readiness file equals the reviewed reference copy" || fail "source: readiness file differs from the reviewed reference copy"
  cmp -s "$NOTES" "$ROOT/docs/lms/proposals/lesson-instructor-notes.sql" && pass "source: notes file equals the reviewed reference copy" || fail "source: notes file differs from the reviewed reference copy"
fi

psql "$PGURL" -v ON_ERROR_STOP=1 -q -f "$ROOT/scripts/release/rehearsal/schema.sql" -f "$ROOT/scripts/release/rehearsal/december-shim.sql" >/dev/null || { echo "FAIL schema"; exit 1; }

# Fixture: people, a live course with a learner and progress (as the 12 published courses have), a held course.
ADMIN=00000000-0000-4000-8000-0000000000a1; OWNER=00000000-0000-4000-8000-0000000000b1; ROSTER=00000000-0000-4000-8000-0000000000b2
TA=00000000-0000-4000-8000-0000000000b3; OTHER=00000000-0000-4000-8000-0000000000b4; LEARNER=00000000-0000-4000-8000-0000000000c1
LIVE=00000000-0000-4000-8000-00000000d001; LIVE_M=00000000-0000-4000-8000-00000000d002; LIVE_L=00000000-0000-4000-8000-00000000d003
HELD=00000000-0000-4000-8000-00000000d101; HELD_M=00000000-0000-4000-8000-00000000d102; HELD_L=00000000-0000-4000-8000-00000000d103
ELSE=00000000-0000-4000-8000-00000000d201; ELSE_M=00000000-0000-4000-8000-00000000d202; ELSE_L=00000000-0000-4000-8000-00000000d203
sql "
insert into user_roles (user_id, role) values ('$ADMIN','admin'), ('$OWNER','instructor'), ('$ROSTER','instructor'), ('$OTHER','instructor'), ('$TA','instructor'), ('$LEARNER','user');
insert into courses (id,title,instructor_id,published,status) values ('$LIVE','Live course','$OWNER',true,'published'), ('$HELD','Held course','$OWNER',true,'published'), ('$ELSE','Another course','$OTHER',true,'published');
insert into course_instructors (course_id,user_id,role) values ('$LIVE','$ROSTER','instructor'), ('$LIVE','$TA','ta'), ('$HELD','$ROSTER','instructor');
insert into modules (id,course_id,title,description,week,position,published) values ('$LIVE_M','$LIVE','s','s',1,0,true), ('$HELD_M','$HELD','s','s',1,0,false), ('$ELSE_M','$ELSE','s','s',1,0,true);
insert into content_items (id,course_id,module_id,type,title,position,published) values ('$LIVE_L','$LIVE','$LIVE_M','page','l',0,true), ('$HELD_L','$HELD','$HELD_M','page','l',0,false), ('$ELSE_L','$ELSE','$ELSE_M','page','l',0,true);
insert into enrollments (user_id,course_id) values ('$LEARNER','$LIVE');
insert into content_item_progressions (user_id,content_item_id,workflow_state) values ('$LEARNER','$LIVE_L','completed');" >/dev/null || { echo "FAIL fixture"; exit 1; }
before() { echo "$(state courses)$(state modules)$(state content_items)$(state enrollments)$(state content_item_progressions)$(state module_progressions)$(state course_instructors)"; }
BEFORE="$(before)"; LEARNER_ROWS="$(state enrollments)$(state content_item_progressions)"

# --- Apply, in filename order, exactly as db-migrate.yml does (file, then ledger row, one psql --single-transaction)
apply() { psql "$PGURL" -v ON_ERROR_STOP=1 --single-transaction -f "$2" -c "insert into supabase_migrations.schema_migrations (version) values ('$1')" > "$WORK/apply-$1.log" 2>&1; }
# With ATOMIC_RUNNER=<path to scripts/db-migrate/apply-atomic.sh> the files go through that runner instead (ledger row
# first, lower versions must already be recorded), so the runner a pull request proposes is rehearsed byte for byte.
if [ -n "${ATOMIC_RUNNER:-}" ]; then
  [ -n "$DIR" ] || { echo "FAIL the runner needs the migrations directory (it reads the version from the file name)"; exit 1; }
  echo "runner sha256 $(sha256sum "$ATOMIC_RUNNER" | cut -d' ' -f1)"
  apply() { PGURL="$PGURL" bash "$ATOMIC_RUNNER" "$2" "$1" > "$WORK/apply-$1.log" 2>&1; }
  if apply "$V_NOTES" "$NOTES"; then fail "runner: the notes file ahead of the readiness file should be refused"; else
    grep -q 'APPLY REFUSED \[33\]' "$WORK/apply-$V_NOTES.log" && pass "runner: the notes file ahead of the readiness file is refused (lower version not recorded)" || fail "runner: out-of-order refusal ($(head -1 "$WORK/apply-$V_NOTES.log" | cut -c1-120))"; fi
  expect "runner: the refused out-of-order run wrote nothing" "$(sql "select (select count(*) from supabase_migrations.schema_migrations)||'/'||coalesce(to_regclass('public.lesson_instructor_notes')::text,'absent')")" "1/absent"
  mkdir -p "$WORK/broken"; printf 'BEGIN;\nCREATE TABLE public.rehearsal_partial (id int);\nSELECT 1/0;\nCOMMIT;\n' > "$WORK/broken/20261216050200_rehearsal_broken.sql"
  if apply 20261216050200 "$WORK/broken/20261216050200_rehearsal_broken.sql"; then fail "runner: a file that fails midway should be refused"; else pass "runner: a file that fails midway is refused"; fi
  expect "runner: the failed file left neither its table nor a ledger row" "$(sql "select (select count(*) from supabase_migrations.schema_migrations where version='20261216050200')||'/'||coalesce(to_regclass('public.rehearsal_partial')::text,'absent')")" "0/absent"
fi
apply "$V_READY" "$READY" && pass "apply: readiness migration" || fail "apply: readiness migration ($(grep -m1 ERROR "$WORK/apply-$V_READY.log"))"
apply "$V_NOTES" "$NOTES" && pass "apply: notes migration" || fail "apply: notes migration ($(grep -m1 ERROR "$WORK/apply-$V_NOTES.log"))"
expect "ledger: both versions recorded, in order after 20261214073132" "$(sql "select string_agg(version, ',' order by version) from supabase_migrations.schema_migrations")" "20261214073132,$V_READY,$V_NOTES"
expect "existing data: courses, sections, lessons, enrollments, progress and rosters are byte-for-byte unchanged" "$(before)" "$BEFORE"
[ -z "${ATOMIC_RUNNER:-}" ] && grep -q 'there is already a transaction in progress' "$WORK/apply-$V_NOTES.log" \
  && echo "NOTE the notes file carries its own BEGIN/COMMIT: its COMMIT ends the workflow's transaction, so the ledger row is written after the schema change, not atomically with it" \
  || pass "apply: notes schema and ledger row share one transaction"
if apply "$V_NOTES" "$NOTES"; then fail "apply: a second run of the notes migration should be refused"; else pass "apply: a second run of the notes migration is refused"; fi
expect "apply: the refused second run left one ledger row and an empty notes table" "$(sql "select (select count(*) from supabase_migrations.schema_migrations where version='$V_NOTES')||'/'||(select count(*) from lesson_instructor_notes)")" "1/0"

# --- Catalog facts the runbook reads back after the real apply
expect "privileges: anon holds nothing on the notes table" "$(sql "select string_agg(p, ',' order by p) from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p where has_table_privilege('anon','public.lesson_instructor_notes',p)")" ""
expect "privileges: authenticated holds SELECT only" "$(sql "select string_agg(p, ',' order by p) from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p where has_table_privilege('authenticated','public.lesson_instructor_notes',p)")" "SELECT"
expect "privileges: row security is on with one SELECT policy" "$(sql "select c.relrowsecurity::text||'/'||(select count(*)||':'||min(cmd) from pg_policies where tablename='lesson_instructor_notes') from pg_class c where c.oid='public.lesson_instructor_notes'::regclass")" "true/1:SELECT"
expect "privileges: anon can execute none of the notes functions" "$(sql "select count(*) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like '%lesson_instructor_notes%' and has_function_privilege('anon', p.oid, 'EXECUTE')")" "0"
expect "privileges: the trigger helper is not callable by signed-in users" "$(sql "select has_function_privilege('authenticated','public.validate_lesson_instructor_notes()','EXECUTE')")" "f"
expect "privileges: every notes function pins search_path" "$(sql "select count(*) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like '%lesson_instructor_notes%' and not coalesce(p.proconfig::text,'') like '%search_path=public%'")" "0"
expect "readiness: catalog_ready_course_ids lists courses with a published lesson in a published section only" "$(as authenticated "$LEARNER" "select string_agg(x::text, ',' order by x::text) from public.catalog_ready_course_ids(array['$LIVE','$HELD','$ELSE']::uuid[]) x")" "$LIVE,$ELSE"
expect "readiness: signed-out visitors get the same list" "$(as anon '' "select count(*) from public.catalog_ready_course_ids(array['$LIVE','$HELD','$ELSE']::uuid[])")" "2"
LEGACY=00000000-0000-4000-8000-00000000d301
sql "insert into course_assignments (course_id,user_id,role) values ('$LEGACY','$TA','ta')" >/dev/null
expect "readiness: a legacy course assignment with another role does not count as an instructor" "$(sql "select public.course_has_instructor('$LEGACY', null)::text")" "false"
sql "insert into course_assignments (course_id,user_id,role) values ('$LEGACY','$ROSTER','instructor')" >/dev/null
expect "readiness: a legacy course assignment with role instructor counts" "$(sql "select public.course_has_instructor('$LEGACY', null)::text")" "true"
sql "delete from course_assignments where course_id='$LEGACY'" >/dev/null

# --- Who may read and save notes
J='{"teaching_notes":"t","source_references":"","discussion_prompts":"","demo_steps":"","timing":""}'
READ="select public.read_lesson_instructor_notes('$LIVE','$LIVE_L')->>'revision'"
SAVE0="select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',0,'$J'::jsonb)->>'revision'"
denied "signed out: reading the table is refused" anon '' "select count(*) from lesson_instructor_notes" "permission denied"
denied "signed out: the read function is refused" anon '' "$READ" "permission denied"
denied "signed out: the save function is refused" anon '' "$SAVE0" "permission denied"
denied "learner (enrolled): read is refused" authenticated "$LEARNER" "$READ" "Course staff access required"
denied "learner (enrolled): save is refused" authenticated "$LEARNER" "$SAVE0" "Course staff access required"
denied "unrelated instructor: read is refused" authenticated "$OTHER" "$READ" "Course staff access required"
denied "unrelated instructor: save is refused" authenticated "$OTHER" "$SAVE0" "Course staff access required"
denied "roster member who is not an instructor: read is refused" authenticated "$TA" "$READ" "Course staff access required"
denied "staff: a lesson paired with another course's id is refused" authenticated "$OTHER" "select public.read_lesson_instructor_notes('$ELSE','$LIVE_L')" "Course staff access required"
expect "roster instructor: reads an empty note at revision 0" "$(as authenticated "$ROSTER" "$READ")" "0"
expect "roster instructor: first save stores revision 1" "$(as authenticated "$ROSTER" "$SAVE0")" "1"
denied "conflict: a second first-save is refused" authenticated "$OWNER" "$SAVE0" "Instructor notes conflict"
expect "primary owner: saving on revision 1 stores revision 2" "$(as authenticated "$OWNER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',1,'$J'::jsonb)->>'revision'")" "2"
denied "conflict: a stale save on revision 1 is refused" authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',1,'$J'::jsonb)" "Instructor notes conflict"
expect "admin: reads the stored revision" "$(as authenticated "$ADMIN" "$READ")" "2"
expect "held course: staff can keep notes on an unpublished lesson" "$(as authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$HELD','$HELD_L',0,'$J'::jsonb)->>'revision'")" "1"
# Two sessions saving on the same revision at the same moment: exactly one may win.
for n in 1 2 3 4; do (as authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',2,'$J'::jsonb)->>'revision'" > "$WORK/race-$n.txt") & done; wait
expect "conflict: of four simultaneous saves on revision 2, one wins and three are refused" "$(grep -lx 3 "$WORK"/race-*.txt | wc -l | tr -d ' ')/$(grep -l 'Instructor notes conflict' "$WORK"/race-*.txt | wc -l | tr -d ' ')/$(sql "select revision from lesson_instructor_notes where lesson_id='$LIVE_L'")" "1/3/3"

# --- Row filter and direct writes
expect "row filter: a learner selecting the table sees no rows" "$(as authenticated "$LEARNER" "select count(*) from lesson_instructor_notes")" "0"
expect "row filter: an unrelated instructor sees no rows" "$(as authenticated "$OTHER" "select count(*) from lesson_instructor_notes")" "0"
expect "row filter: course staff see their own course's rows" "$(as authenticated "$ROSTER" "select count(*) from lesson_instructor_notes")" "2"
for w in "insert into lesson_instructor_notes (lesson_id,course_id,updated_by) values ('$ELSE_L','$ELSE','$OTHER')" "update lesson_instructor_notes set teaching_notes='x'" "delete from lesson_instructor_notes" "truncate lesson_instructor_notes"; do
  denied "direct write refused even for staff: ${w%% lesson*}" authenticated "$ROSTER" "$w" "permission denied"
done
denied "payload: a missing field is refused" authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',3,'{\"teaching_notes\":\"t\"}'::jsonb)" "Exactly five notes fields"
denied "payload: a negative revision is refused" authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',-1,'$J'::jsonb)" "Invalid notes revision"
denied "payload: an oversized field is refused" authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',3,jsonb_set('$J'::jsonb,'{timing}',to_jsonb(repeat('x',20001))))" "Invalid notes field"
expect "separation: no note text reached lesson settings or content" "$(sql "select count(*) from content_items where settings::text like '%teaching_notes%' or content like '%teaching_notes%'")" "0"
expect "existing data: learner rows still unchanged after all notes activity" "$(state enrollments)$(state content_item_progressions)" "$LEARNER_ROWS"

# --- Reversible rollback keeps the notes
ROWS="$(state lesson_instructor_notes)"
psql "$PGURL" -v ON_ERROR_STOP=1 -q -f "$ROOT/docs/lms/proposals/lesson-instructor-notes-rollback.sql" >/dev/null 2>&1 && pass "rollback: runs" || fail "rollback: did not run"
denied "rollback: staff can no longer read" authenticated "$ROSTER" "$READ" "permission denied"
denied "rollback: staff can no longer save" authenticated "$ROSTER" "select public.save_lesson_instructor_notes('$LIVE','$LIVE_L',3,'$J'::jsonb)" "permission denied"
expect "rollback: stored notes are kept exactly" "$(state lesson_instructor_notes)" "$ROWS"

echo "december rehearsal: $fails failure(s)"
[ "$fails" -eq 0 ]
