-- ABOUTME: Exact-ID rollback of the latest activation of "Prompt Engineering with Gemini & AI Studio", restoring only the flags that activation changed.
-- ABOUTME: Generated from docs/lms/release/activation-manifest.json (version 2); edit the manifest, not this file.
--
-- A single DO statement: it reads the audit snapshot the activation wrote and compares every row with it.
--   v_mode 'strict' (default): if any lesson or the section was written to since activation, it stops and changes
--     nothing, so a legitimate edit is never overridden. Otherwise it restores the 8 recorded flags.
--   v_mode 'hide_section_only': emergency hold. It sets only the section back to unpublished, which hides every
--     lesson from learners, leaves the lesson rows exactly as they are and records which rows had drifted.
-- It never deletes anything and never touches the course parent, enrollments or learner progress; their counts
-- are recorded in the audit row so they can be shown unchanged.
DO $rollback$
DECLARE
  v_mode text := 'strict';
  v_reason text := 'REPLACE_WITH_REASON';
  v_course constant uuid := 'a1e55000-0000-4000-8000-0000000000c2';
  v_module constant uuid := 'a1e55000-0000-4000-8000-00000000c2a1';
  v_ids constant uuid[] := ARRAY['a1e55000-0000-4000-8000-00000000c201', 'a1e55000-0000-4000-8000-00000000c202', 'a1e55000-0000-4000-8000-00000000c203', 'a1e55000-0000-4000-8000-00000000c204', 'a1e55000-0000-4000-8000-00000000c205', 'a1e55000-0000-4000-8000-00000000c206', 'a1e55000-0000-4000-8000-00000000c207']::uuid[];
  v_act public.audit_logs%ROWTYPE;
  v_drift uuid[];
  v_module_drift boolean;
  v_before_lessons jsonb; v_after_lessons jsonb; v_before_module jsonb; v_after_module jsonb;
  v_enrollments bigint; v_lesson_progress bigint; v_section_progress bigint;
  v_ready boolean;
  n integer;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);
  PERFORM set_config('lock_timeout', '5s', true);

  IF v_mode NOT IN ('strict', 'hide_section_only') THEN RAISE EXCEPTION 'v_mode must be strict or hide_section_only.'; END IF;
  IF v_reason ~ '^REPLACE_' OR length(btrim(v_reason)) < 8 THEN RAISE EXCEPTION 'Set v_reason to why this course is being rolled back.'; END IF;

  SELECT a.* INTO v_act FROM public.audit_logs a
   WHERE a.action = 'gai_course_activation' AND a.table_name = 'courses' AND a.record_id = v_course
     AND NOT EXISTS (SELECT 1 FROM public.audit_logs r
                      WHERE r.action = 'gai_course_activation_rollback' AND r.record_id = v_course
                        AND r.new_values->>'activation_id' = a.new_values->>'activation_id'
                        AND r.new_values->>'mode' = 'strict')
   ORDER BY a.created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No activation of this course is waiting to be rolled back.'; END IF;

  IF (v_act.new_values->'module'->>'id')::uuid IS DISTINCT FROM v_module
     OR (SELECT count(*) FROM jsonb_array_elements(v_act.new_values->'lessons')) <> 7
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_act.new_values->'lessons') s WHERE (s->>'id')::uuid <> ALL (v_ids)) THEN
    RAISE EXCEPTION 'The audit snapshot does not match the approved section and lesson list.';
  END IF;

  PERFORM 1 FROM public.modules WHERE id = v_module AND course_id = v_course FOR UPDATE;
  PERFORM 1 FROM public.content_items WHERE id = ANY (v_ids) FOR UPDATE;

  -- Intervening writes: any row that no longer equals what the activation left behind.
  SELECT array_agg((s->>'id')::uuid) INTO v_drift FROM jsonb_array_elements(v_act.new_values->'lessons') s
   WHERE NOT EXISTS (
     SELECT 1 FROM public.content_items ci
      WHERE ci.id = (s->>'id')::uuid AND ci.course_id = v_course AND ci.module_id = v_module AND ci.published IS TRUE
        AND ci.updated_at = (s->>'updated_at')::timestamptz AND md5(to_jsonb(ci)::text) = s->>'row_md5');
  v_module_drift := NOT EXISTS (
     SELECT 1 FROM public.modules m WHERE m.id = v_module AND m.course_id = v_course AND m.published IS TRUE
        AND md5(to_jsonb(m)::text) = v_act.new_values->'module'->>'row_md5');

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at) ORDER BY ci.position)
    INTO v_before_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published) INTO v_before_module FROM public.modules m WHERE m.id = v_module;
  SELECT count(*) INTO v_enrollments FROM public.enrollments en WHERE en.course_id = v_course;
  SELECT count(*) INTO v_lesson_progress FROM public.content_item_progressions p WHERE p.content_item_id = ANY (v_ids);
  SELECT count(*) INTO v_section_progress FROM public.module_progressions p WHERE p.module_id = v_module;

  IF v_mode = 'strict' THEN
    IF v_drift IS NOT NULL OR v_module_drift THEN
      RAISE EXCEPTION 'Rows were written to after activation (lessons: %, section changed: %). Nothing was changed. Review those edits, or rerun with v_mode hide_section_only to hide the course without touching them.', coalesce(v_drift::text, 'none'), v_module_drift;
    END IF;
    -- Section first, so learners lose access before any lesson flag moves.
    UPDATE public.modules SET published = (v_act.old_values->'module'->>'published')::boolean
     WHERE id = v_module AND course_id = v_course AND published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'Expected to restore 1 section, changed %.', n; END IF;
    UPDATE public.content_items ci SET published = (s->>'published')::boolean
      FROM jsonb_array_elements(v_act.old_values->'lessons') s
     WHERE ci.id = (s->>'id')::uuid AND ci.id = ANY (v_ids) AND ci.course_id = v_course AND ci.module_id = v_module
       AND ci.published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 7 THEN RAISE EXCEPTION 'Expected to restore 7 lessons, changed %.', n; END IF;
  ELSE
    UPDATE public.modules SET published = false WHERE id = v_module AND course_id = v_course AND published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n > 1 THEN RAISE EXCEPTION 'Expected to hide at most 1 section, changed %.', n; END IF;
  END IF;

  IF to_regprocedure('public.course_has_deliverable_lesson(uuid)') IS NOT NULL THEN
    EXECUTE 'SELECT public.course_has_deliverable_lesson($1)' INTO v_ready USING v_course;
    IF v_ready IS TRUE THEN RAISE EXCEPTION 'Course is still deliverable to learners after the rollback.'; END IF;
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at) ORDER BY ci.position)
    INTO v_after_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published) INTO v_after_module FROM public.modules m WHERE m.id = v_module;

  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_values, new_values)
  VALUES (NULL, 'gai_course_activation_rollback', 'courses', v_course,
          jsonb_build_object('module', v_before_module, 'lessons', v_before_lessons),
          jsonb_build_object('activation_id', v_act.new_values->>'activation_id', 'mode', v_mode, 'reason', btrim(v_reason),
                             'drifted_lessons', to_jsonb(coalesce(v_drift, ARRAY[]::uuid[])), 'section_drifted', v_module_drift,
                             'enrollments_kept', v_enrollments, 'lesson_progress_rows_kept', v_lesson_progress,
                             'section_progress_rows_kept', v_section_progress,
                             'module', v_after_module, 'lessons', v_after_lessons));

  RAISE NOTICE 'Rolled back % in % mode; enrollments kept: %, progress rows kept: %.', v_course, v_mode, v_enrollments, v_lesson_progress + v_section_progress;
END
$rollback$;
