-- ABOUTME: Read-only preflight for the main project before applying course readiness enforcement and instructor notes.
-- ABOUTME: Every statement only reads; stop if any result differs from the expected value in its comment.

-- 1. New objects must not exist yet (expected: every column NULL).
SELECT to_regclass('public.lesson_instructor_notes') AS notes_table,
       to_regprocedure('public.read_lesson_instructor_notes(uuid,uuid)') AS notes_read,
       to_regprocedure('public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)') AS notes_save,
       to_regprocedure('public.can_access_lesson_instructor_notes(uuid,uuid)') AS notes_access,
       to_regprocedure('public.catalog_ready_course_ids(uuid[])') AS catalog_ready,
       to_regprocedure('public.course_has_deliverable_lesson(uuid)') AS deliverable,
       to_regprocedure('public.course_has_instructor(uuid,uuid)') AS has_instructor;

-- 2. Helpers the proposals call must exist with these signatures (expected: no NULL).
SELECT to_regprocedure('public.has_role(uuid,public.app_role)') AS has_role,
       to_regprocedure('public.has_admin_access(uuid)') AS has_admin_access,
       to_regprocedure('public.is_course_instructor(uuid,uuid)') AS is_course_instructor,
       to_regprocedure('auth.uid()') AS auth_uid, to_regprocedure('auth.role()') AS auth_role;

-- 3. Existing triggers on the tables that gain a trigger or are touched at activation (record the list; names must not collide).
SELECT c.relname, t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('courses', 'enrollments', 'modules', 'content_items') AND NOT t.tgisinternal ORDER BY 1, 2;

-- 4. Published courses that the enrollment rule would hold (expected on 2026-12-16: exactly the six imported
--    courses, each with 0 enrollments; every other published course is deliverable and keeps enrolling).
SELECT c.id, c.title, c.instructor_id IS NOT NULL AS has_owner,
       (SELECT count(*) FROM public.course_instructors ci WHERE ci.course_id = c.id) AS roster,
       EXISTS (SELECT 1 FROM public.content_items i JOIN public.modules m ON m.id = i.module_id
               WHERE m.course_id = c.id AND m.published AND i.published) AS deliverable,
       (SELECT count(*) FROM public.enrollments e WHERE e.course_id = c.id) AS enrollments
FROM public.courses c WHERE c.published = true ORDER BY deliverable, c.title;

-- 5. Snapshot to compare after applying (expected: identical before and after; the change writes no data).
SELECT (SELECT count(*) FROM public.enrollments) AS enrollments, (SELECT count(*) FROM public.courses WHERE published) AS published_courses,
       (SELECT count(*) FROM public.modules WHERE published) AS published_sections, (SELECT count(*) FROM public.content_items WHERE published) AS published_lessons,
       (SELECT count(*) FROM public.course_instructors) AS roster_rows;

-- 6. Latest recorded migration version (the new migration files must use later, unused versions).
SELECT version FROM supabase_migrations.schema_migrations ORDER BY version DESC LIMIT 3;
