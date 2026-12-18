-- ABOUTME: Disposable LOCAL Supabase schema/role/notes witnesses after exact December SQL.
-- ABOUTME: No hosted credentials or real learner records; synthetic IDs and rollback-safe isolated stack only.
\set ON_ERROR_STOP on
\echo December migration object and grant witnesses
DO $check$
BEGIN
  IF to_regclass('public.lesson_instructor_notes') IS NULL
     OR to_regprocedure('public.catalog_ready_course_ids(uuid[])') IS NULL
     OR to_regprocedure('public.read_lesson_instructor_notes(uuid,uuid)') IS NULL
     OR to_regprocedure('public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)') IS NULL THEN
    RAISE EXCEPTION 'December LMS migration objects missing';
  END IF;
  IF (SELECT count(*) FROM pg_trigger WHERE tgname IN
      ('enforce_course_publication_readiness','enforce_enrollment_readiness') AND NOT tgisinternal) <> 2 THEN
    RAISE EXCEPTION 'Readiness/enrollment triggers missing';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.lesson_instructor_notes'::regclass) THEN
    RAISE EXCEPTION 'Instructor notes RLS disabled';
  END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public'
      AND tablename='lesson_instructor_notes') <> 1 THEN
    RAISE EXCEPTION 'Unexpected notes RLS policy count';
  END IF;
  IF has_table_privilege('anon','public.lesson_instructor_notes','select')
     OR has_table_privilege('authenticated','public.lesson_instructor_notes','insert')
     OR has_table_privilege('authenticated','public.lesson_instructor_notes','truncate')
     OR has_function_privilege('anon','public.read_lesson_instructor_notes(uuid,uuid)','execute')
     OR has_function_privilege('anon','public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)','execute')
     OR has_function_privilege('authenticated','public.validate_lesson_instructor_notes()','execute') THEN
    RAISE EXCEPTION 'Browser role grants too broad';
  END IF;
  IF NOT has_function_privilege('authenticated','public.read_lesson_instructor_notes(uuid,uuid)','execute')
     OR NOT has_function_privilege('authenticated','public.save_lesson_instructor_notes(uuid,uuid,integer,jsonb)','execute') THEN
    RAISE EXCEPTION 'Authorized notes RPC grant missing';
  END IF;
END
$check$;

\echo Creating local-only staff fixture for owner, roster, and unrelated role tests
INSERT INTO public.courses (id,title,description,category,level,published,instructor_id)
VALUES ('d1202612-0000-4000-8000-000000000001','December isolated QA fixture',
        'Synthetic local only','data-science','beginner',false,'e2e00000-0000-4000-8000-000000000001'),
       ('d1202612-0000-4000-8000-000000000005','December unrelated QA fixture',
        'Synthetic local only','data-science','beginner',false,'e2e00000-0000-4000-8000-000000000001');
INSERT INTO public.modules (id,course_id,title,position,published)
VALUES ('d1202612-0000-4000-8000-000000000002','d1202612-0000-4000-8000-000000000001','Synthetic module',1,true),
       ('d1202612-0000-4000-8000-000000000006','d1202612-0000-4000-8000-000000000005','Other module',1,true);
INSERT INTO public.content_items (id,course_id,module_id,type,title,content,position,published)
VALUES ('d1202612-0000-4000-8000-000000000003','d1202612-0000-4000-8000-000000000001',
        'd1202612-0000-4000-8000-000000000002','lesson','Synthetic lesson','Local only',1,true),
       ('d1202612-0000-4000-8000-000000000007','d1202612-0000-4000-8000-000000000005',
        'd1202612-0000-4000-8000-000000000006','lesson','Unrelated lesson','Local only',1,true);
INSERT INTO public.course_instructors (course_id,user_id,role)
VALUES ('d1202612-0000-4000-8000-000000000001','e2e00000-0000-4000-8000-000000000002','instructor');

\echo Verify same-course readiness and publication transition
DO $ready$
BEGIN
  IF NOT public.course_has_deliverable_lesson('d1202612-0000-4000-8000-000000000001')
     OR NOT public.course_has_instructor('d1202612-0000-4000-8000-000000000001',NULL)
     OR public.course_has_deliverable_lesson('d1202612-0000-4000-8000-000000000009') THEN
    RAISE EXCEPTION 'Course readiness witness failed';
  END IF;
END
$ready$;
UPDATE public.courses SET published=true WHERE id='d1202612-0000-4000-8000-000000000001';
DO $catalog$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.catalog_ready_course_ids(
    ARRAY['d1202612-0000-4000-8000-000000000001'::uuid]))
    OR EXISTS (SELECT 1 FROM public.catalog_ready_course_ids(
    ARRAY['d1202612-0000-4000-8000-000000000005'::uuid])) THEN
    RAISE EXCEPTION 'Catalog readiness witness failed';
  END IF;
END
$catalog$;

\echo Admin save and read via authenticated role
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','e2e00000-0000-4000-8000-000000000001',true);
DO $staff$
DECLARE n jsonb;
BEGIN
  n := public.save_lesson_instructor_notes(
    'd1202612-0000-4000-8000-000000000001',
    'd1202612-0000-4000-8000-000000000003',0,
    '{"teaching_notes":"Admin local fixture note","source_references":"","discussion_prompts":"","demo_steps":"","timing":""}'::jsonb);
  IF (n->>'revision')::int <> 1 THEN RAISE EXCEPTION 'Admin insert revision mismatch'; END IF;
  n := public.read_lesson_instructor_notes(
    'd1202612-0000-4000-8000-000000000001',
    'd1202612-0000-4000-8000-000000000003');
  IF n->>'teaching_notes' <> 'Admin local fixture note' THEN RAISE EXCEPTION 'Admin readback mismatch'; END IF;
END
$staff$;
COMMIT;

\echo Roster-only instructor update, saved revision check and unrelated denial
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','e2e00000-0000-4000-8000-000000000002',true);
DO $roster$
DECLARE n jsonb; conflict_seen boolean := false; denial_seen boolean := false;
BEGIN
  n := public.save_lesson_instructor_notes(
    'd1202612-0000-4000-8000-000000000001',
    'd1202612-0000-4000-8000-000000000003',1,
    '{"teaching_notes":"Roster edit","source_references":"","discussion_prompts":"","demo_steps":"","timing":""}'::jsonb);
  IF (n->>'revision')::int <> 2 THEN RAISE EXCEPTION 'Roster update revision mismatch'; END IF;
  BEGIN
    PERFORM public.save_lesson_instructor_notes(
      'd1202612-0000-4000-8000-000000000001',
      'd1202612-0000-4000-8000-000000000003',1,
      '{"teaching_notes":"Conflicting edit","source_references":"","discussion_prompts":"","demo_steps":"","timing":""}'::jsonb);
  EXCEPTION WHEN SQLSTATE '40001' THEN conflict_seen := true;
  END;
  IF NOT conflict_seen THEN RAISE EXCEPTION 'Stale revision was not rejected'; END IF;
  BEGIN
    PERFORM public.read_lesson_instructor_notes(
      'd1202612-0000-4000-8000-000000000005',
      'd1202612-0000-4000-8000-000000000007');
  EXCEPTION WHEN SQLSTATE '42501' THEN denial_seen := true;
  END;
  IF NOT denial_seen THEN RAISE EXCEPTION 'Unrelated instructor gained access'; END IF;
END
$roster$;
COMMIT;

\echo Ordinary member RLS and RPC denial
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','e2e00000-0000-4000-8000-000000000003',true);
DO $member$
DECLARE denied boolean := false;
BEGIN
  BEGIN
    PERFORM public.read_lesson_instructor_notes(
      'd1202612-0000-4000-8000-000000000001',
      'd1202612-0000-4000-8000-000000000003');
  EXCEPTION WHEN SQLSTATE '42501' THEN denied := true;
  END;
  IF NOT denied THEN RAISE EXCEPTION 'Learner read RPC was allowed'; END IF;
  IF EXISTS (SELECT 1 FROM public.lesson_instructor_notes WHERE
      lesson_id='d1202612-0000-4000-8000-000000000003') THEN
    RAISE EXCEPTION 'Learner RLS leaked staff note';
  END IF;
END
$member$;
ROLLBACK;

\echo Local learner progress/checkpoint-backend save, reload and ownership witness
-- A local E2E member gets access only to the synthetic ready course.
INSERT INTO public.enrollments (user_id,course_id)
VALUES ('e2e00000-0000-4000-8000-000000000003',
        'd1202612-0000-4000-8000-000000000001');
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','e2e00000-0000-4000-8000-000000000003',true);
INSERT INTO public.content_item_progressions (user_id,content_item_id,workflow_state)
VALUES ('e2e00000-0000-4000-8000-000000000003',
        'd1202612-0000-4000-8000-000000000003','unread');
UPDATE public.content_item_progressions SET workflow_state='completed'
WHERE user_id='e2e00000-0000-4000-8000-000000000003'
 AND content_item_id='d1202612-0000-4000-8000-000000000003';
DO $progress$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.content_item_progressions
 WHERE user_id='e2e00000-0000-4000-8000-000000000003'
 AND content_item_id='d1202612-0000-4000-8000-000000000003'
 AND workflow_state='completed') THEN
   RAISE EXCEPTION 'Local learner progress did not persist';
 END IF;
END
$progress$;
COMMIT;
-- This is backend progression persistence, not a substitute for guided-lab checkpoint UI testing.

\echo December disposable stack witnesses PASS
