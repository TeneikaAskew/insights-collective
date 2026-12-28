-- ABOUTME: Read-only notes installation witnesses; run ONLY after separately authorized installation.
-- ABOUTME: This file does not install anything, call a save RPC, return private note text or modify records.
-- Expected results: ../instructor-notes-release-checks.md. Any mismatch/NULL/error is HOLD.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

-- P1. Expected readiness_rows=notes_rows=1, later_rows=0, latest=20261216050100.
SELECT count(*) FILTER (WHERE version = '20261216050000') AS readiness_rows,
       count(*) FILTER (WHERE version = '20261216050100') AS notes_rows,
       count(*) FILTER (WHERE version > '20261216050100') AS later_rows, max(version) AS latest
FROM supabase_migrations.schema_migrations;

-- P2. One table, relkind=r, RLS=true, FORCE RLS=false (as authored). Owner must be a trusted migration role.
SELECT n.nspname, c.relname, c.relkind, c.relrowsecurity, c.relforcerowsecurity,
       pg_get_userbyid(c.relowner) AS owner
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.oid = to_regclass('public.lesson_instructor_notes');
-- Exactly one SELECT policy for authenticated, no WITH CHECK or write policy.
SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lesson_instructor_notes'
ORDER BY policyname;
-- PK lesson_id; two FKs with ON DELETE CASCADE to content_items(id) and courses(id); course_id index.
SELECT conname, pg_get_constraintdef(oid) AS definition FROM pg_constraint
WHERE conrelid = to_regclass('public.lesson_instructor_notes') ORDER BY conname;
SELECT indexname, indexdef FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'lesson_instructor_notes' ORDER BY indexname;

-- P3. Table privilege matrix: anon all FALSE; authenticated SELECT only; service_role all TRUE.
WITH roles(role_name) AS (VALUES ('anon'),('authenticated'),('service_role')),
privileges(privilege_name) AS (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER'))
SELECT r.role_name, v.privilege_name,
       has_table_privilege(r.role_name, to_regclass('public.lesson_instructor_notes'), v.privilege_name) AS allowed
FROM roles r CROSS JOIN privileges v ORDER BY 1,2;
-- PUBLIC table ACL and all browser column-level grants must be EMPTY.
SELECT a.privilege_type AS unexpected_public_table_grant
FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
WHERE c.oid = to_regclass('public.lesson_instructor_notes') AND a.grantee = 0;
SELECT a.attname, x.privilege_type, x.grantee
FROM pg_attribute a CROSS JOIN LATERAL aclexplode(a.attacl) x
WHERE a.attrelid = to_regclass('public.lesson_instructor_notes')
  AND x.grantee IN (0, (SELECT oid FROM pg_roles WHERE rolname='anon'),
                      (SELECT oid FROM pg_roles WHERE rolname='authenticated'));

-- P4. Four rows, all present/fixed_search_path/public_execute_absent TRUE; anon_execute always FALSE.
-- Access/read/save: SECURITY DEFINER=true, authenticated/service_role execute=true.
-- Validator: SECURITY DEFINER=false, authenticated execute=false (service privilege not prescribed here).
-- Access/read volatility=s, save/validator=v. Review definitions for authorization before data access,
-- exact five string fields, 20,000-character limit, immutable identity and atomic revision handling.
WITH expected(signature) AS (VALUES
  ('public.can_access_lesson_instructor_notes(uuid,uuid)'),
  ('public.read_lesson_instructor_notes(uuid,uuid)'),
  ('public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)'),
  ('public.validate_lesson_instructor_notes()'))
SELECT e.signature, p.oid IS NOT NULL AS present, p.prosecdef AS security_definer,
       p.provolatile, 'search_path=public' = ANY(p.proconfig) AS fixed_search_path,
       pg_get_userbyid(p.proowner) AS owner,
       has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
       has_function_privilege('service_role',p.oid,'EXECUTE') AS service_execute,
       NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
                   WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute_absent,
       pg_get_functiondef(p.oid) AS definition
FROM expected e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature) ORDER BY 1;
-- Exactly these four signatures; any overload is drift, even if the four expected functions exist.
SELECT p.oid::regprocedure AS notes_function FROM pg_proc p
JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname IN
  ('can_access_lesson_instructor_notes','read_lesson_instructor_notes',
   'save_lesson_instructor_notes','validate_lesson_instructor_notes') ORDER BY 1;

-- P5. One enabled BEFORE INSERT OR UPDATE row trigger bound to the validator on the notes table.
SELECT t.tgname, t.tgenabled, t.tgfoid::regprocedure AS function, pg_get_triggerdef(t.oid) AS definition
FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.lesson_instructor_notes') AND NOT t.tgisinternal
ORDER BY t.tgname;

-- P6. Zero notes immediately after first schema installation, BEFORE any designated fixture tests/import.
-- A missing table raises an error intentionally; a failed/partial install must not look like an empty table.
SELECT count(*) AS notes_rows_before_qa FROM public.lesson_instructor_notes;

-- P7. Compare to the fresh preflight query-5 baseline; notes DDL changes none of these counts.
SELECT (SELECT count(*) FROM public.enrollments) AS enrollments,
       (SELECT count(*) FROM public.courses WHERE published) AS published_courses,
       (SELECT count(*) FROM public.modules WHERE published) AS published_sections,
       (SELECT count(*) FROM public.content_items WHERE published) AS published_lessons,
       (SELECT count(*) FROM public.course_instructors) AS roster_rows;
-- Re-run preflight queries 2-5 and 7-10 for readiness/hold invariants, NOT preflight's notes-absent/ledger checks.
ROLLBACK;
