-- ABOUTME: Read-only notes preflight AFTER the 2026-12-27 readiness installation (PR #227).
-- ABOUTME: Expectations and stop conditions: ../instructor-notes-release-checks.md. No DDL or save RPC.
-- Run as the approved metadata-reading operator; this is not a browser-role authorization test.
-- psql: -X -v ON_ERROR_STOP=1 -f <this file>. Never dispatch this file as a migration.
-- Any SQL error, missing/unexpected row, NULL predicate or mismatch is HOLD; never repair the ledger here.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

-- 1a. Readiness is INSTALLED: all five non-NULL. Do not reapply 20261216050000.
SELECT to_regprocedure('public.catalog_ready_course_ids(uuid[])') AS catalog_ready,
       to_regprocedure('public.course_has_deliverable_lesson(uuid)') AS deliverable,
       to_regprocedure('public.course_has_instructor(uuid,uuid)') AS has_instructor,
       to_regprocedure('public.enforce_course_publication_readiness()') AS publication_trigger_function,
       to_regprocedure('public.enforce_enrollment_readiness()') AS enrollment_trigger_function;

-- 1b. Notes NOT installed: six NULLs, then two EMPTY inventories (including unexpected overloads).
SELECT to_regclass('public.lesson_instructor_notes') AS notes_table,
       to_regclass('public.lesson_instructor_notes_course_idx') AS notes_index,
       to_regprocedure('public.read_lesson_instructor_notes(uuid,uuid)') AS notes_read,
       to_regprocedure('public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)') AS notes_save,
       to_regprocedure('public.can_access_lesson_instructor_notes(uuid,uuid)') AS notes_access,
       to_regprocedure('public.validate_lesson_instructor_notes()') AS notes_validation;
SELECT p.oid::regprocedure AS unexpected_notes_function
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN
  ('read_lesson_instructor_notes', 'save_lesson_instructor_notes',
   'can_access_lesson_instructor_notes', 'validate_lesson_instructor_notes') ORDER BY 1;
SELECT t.tgname AS unexpected_notes_trigger, c.relname
FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND NOT t.tgisinternal
  AND (c.relname = 'lesson_instructor_notes' OR t.tgname = 'validate_lesson_instructor_notes');

-- 2. All helpers non-NULL. Notes uses has_role(admin), NOT has_admin_access/is_course_instructor.
SELECT to_regprocedure('public.has_role(uuid,public.app_role)') AS has_role,
       to_regprocedure('public.has_admin_access(uuid)') AS has_admin_access,
       to_regprocedure('public.is_course_instructor(uuid,uuid)') AS is_course_instructor,
       to_regprocedure('auth.uid()') AS auth_uid, to_regprocedure('auth.role()') AS auth_role;

-- 3. Record triggers; readiness triggers are EXPECTED, enabled, bound to the correct tables/functions.
SELECT c.relname, t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('courses', 'enrollments', 'modules', 'content_items')
  AND NOT t.tgisinternal ORDER BY 1, 2;
WITH expected(table_name, trigger_name, signature) AS (VALUES
  ('courses','enforce_course_publication_readiness','public.enforce_course_publication_readiness()'),
  ('enrollments','enforce_enrollment_readiness','public.enforce_enrollment_readiness()'))
SELECT e.*, count(t.oid) = 1 AND bool_and(t.tgenabled = 'O'
       AND t.tgfoid = to_regprocedure(e.signature)) AS installed_and_enabled
FROM expected e LEFT JOIN pg_namespace n ON n.nspname = 'public'
LEFT JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = e.table_name
LEFT JOIN pg_trigger t ON t.tgrelid = c.oid AND t.tgname = e.trigger_name AND NOT t.tgisinternal
GROUP BY e.table_name, e.trigger_name, e.signature ORDER BY 1;

-- 4. Historically 12 published parents: only the six imported ones are non-deliverable, each with 0 enrollments.
-- Match BOTH course relationships, exactly as the installed predicate does.
SELECT c.id, c.title, c.instructor_id IS NOT NULL AS has_owner,
       (SELECT count(*) FROM public.course_instructors ci WHERE ci.course_id = c.id) AS roster,
       EXISTS (SELECT 1 FROM public.content_items i JOIN public.modules m ON m.id = i.module_id
               WHERE m.course_id = c.id AND i.course_id = c.id AND m.published AND i.published) AS deliverable,
       (SELECT count(*) FROM public.enrollments e WHERE e.course_id = c.id) AS enrollments
FROM public.courses c WHERE c.published = true ORDER BY deliverable, c.title;

-- 5. Keep this query number. PR #227 baseline: 34,12,25,64,7 on 2026-12-27.
-- Capture FRESH values and compare after notes installation. Investigate later traffic; never reset counts.
SELECT (SELECT count(*) FROM public.enrollments) AS enrollments,
       (SELECT count(*) FROM public.courses WHERE published) AS published_courses,
       (SELECT count(*) FROM public.modules WHERE published) AS published_sections,
       (SELECT count(*) FROM public.content_items WHERE published) AS published_lessons,
       (SELECT count(*) FROM public.course_instructors) AS roster_rows;

-- 6. Expected: readiness_rows=1, notes_rows=0, later_rows=0, latest=20261216050000; duplicates EMPTY.
SELECT count(*) FILTER (WHERE version = '20261216050000') AS readiness_rows,
       count(*) FILTER (WHERE version = '20261216050100') AS notes_rows,
       count(*) FILTER (WHERE version > '20261216050000') AS later_rows, max(version) AS latest
FROM supabase_migrations.schema_migrations;
SELECT version, count(*) FROM supabase_migrations.schema_migrations
GROUP BY version HAVING count(*) <> 1 ORDER BY version;
-- Compare this complete list with lower repository versions before any separately approved dispatch.
SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;

-- 7. Five rows: present/security_definer/fixed_search_path/public_execute_absent all TRUE.
-- Only catalog_ready_course_ids permits anon/authenticated; the other four must deny both.
-- Review each definition against the committed readiness SQL; existence/grants alone do not prove behavior.
WITH expected(signature) AS (VALUES
  ('public.catalog_ready_course_ids(uuid[])'), ('public.course_has_deliverable_lesson(uuid)'),
  ('public.course_has_instructor(uuid,uuid)'), ('public.enforce_course_publication_readiness()'),
  ('public.enforce_enrollment_readiness()'))
SELECT e.signature, p.oid IS NOT NULL AS present, p.prosecdef AS security_definer,
       'search_path=public' = ANY(p.proconfig) AS fixed_search_path,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
       NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                   WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE') AS public_execute_absent,
       pg_get_functiondef(p.oid) AS definition
FROM expected e LEFT JOIN pg_proc p ON p.oid = to_regprocedure(e.signature) ORDER BY 1;

-- 8. Six exact held parents: present/parent_published/has_owner TRUE, modules=1, lessons=expected_lessons,
-- published_modules=published_lessons=enrollments=0. No person identity or note text is emitted.
WITH held(course_id, expected_lessons) AS (VALUES
  ('a1e55000-0000-4000-8000-0000000000c1'::uuid,6),
  ('a1e55000-0000-4000-8000-0000000000c2'::uuid,7),
  ('a1e55000-0000-4000-8000-0000000000c3'::uuid,4),
  ('a1e55000-0000-4000-8000-0000000000c4'::uuid,7),
  ('a1e55000-0000-4000-8000-0000000000c5'::uuid,7),
  ('a1e55000-0000-4000-8000-0000000000b2'::uuid,6))
SELECT h.course_id, c.id IS NOT NULL AS present, c.published AS parent_published,
       c.instructor_id IS NOT NULL AS has_owner, h.expected_lessons,
       (SELECT count(*) FROM public.modules m WHERE m.course_id = h.course_id) AS modules,
       (SELECT count(*) FROM public.modules m WHERE m.course_id = h.course_id AND m.published) AS published_modules,
       (SELECT count(*) FROM public.content_items i WHERE i.course_id = h.course_id) AS lessons,
       (SELECT count(*) FROM public.content_items i WHERE i.course_id = h.course_id AND i.published) AS published_lessons,
       (SELECT count(*) FROM public.enrollments e WHERE e.course_id = h.course_id) AS enrollments
FROM held h LEFT JOIN public.courses c ON c.id = h.course_id ORDER BY h.course_id;

-- 9. Installed public RPC vs same-course relational oracle: ready_ids=6, missing_ids=unexpected_ids=0.
-- Repeat the RPC through anon and learner API sessions separately; an operator result does not prove RLS.
WITH published AS (SELECT id FROM public.courses WHERE published),
expected AS (SELECT c.id FROM published c WHERE EXISTS (
  SELECT 1 FROM public.content_items i JOIN public.modules m ON m.id = i.module_id
  WHERE i.course_id = c.id AND m.course_id = c.id AND m.published AND i.published)),
actual AS (SELECT public.catalog_ready_course_ids(ARRAY(SELECT id FROM published)) AS id)
SELECT (SELECT count(*) FROM actual) AS ready_ids,
       (SELECT count(*) FROM (SELECT id FROM expected EXCEPT SELECT id FROM actual) missing) AS missing_ids,
       (SELECT count(*) FROM (SELECT id FROM actual EXCEPT SELECT id FROM expected) extra) AS unexpected_ids;

-- 10. Cross-course module/lesson mismatches: EMPTY. Do not repair existing rows here.
SELECT i.id AS lesson_id, i.course_id AS lesson_course, m.course_id AS module_course
FROM public.content_items i JOIN public.modules m ON m.id = i.module_id
WHERE i.course_id IS DISTINCT FROM m.course_id;
ROLLBACK;
