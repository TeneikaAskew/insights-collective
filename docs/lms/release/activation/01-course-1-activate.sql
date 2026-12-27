-- ABOUTME: Exact-ID activation of "Understanding AI & Machine Learning": its one section and 6 approved lessons, in one atomic statement.
-- ABOUTME: Generated from docs/lms/release/activation-manifest.json (version 2); edit the manifest, not this file.
--
-- Run only from the main project, only at runbook step 6, after steps 1-5 passed. This file is a single DO
-- statement: it either changes exactly 7 publication flags and writes one audit snapshot, or changes nothing.
-- It never touches the course parent, enrollments, progress, grants, policies or any other course.
-- Fill in the two values below first; the placeholders are refused.
-- This file names no person. Run it only as prepared by scripts/release/prepare-course-activation.mjs, which sets the
-- approved owner's profile id and the approval salt for this transaction from the private approval record. Without
-- them, or with an identity that does not match the commitment below, the statement stops before any lock or write.
DO $activation$
DECLARE
  v_served_release text := 'REPLACE_WITH_VERIFIED_SERVED_COMMIT';   -- 40-character commit the published site was verified to serve (step 5)
  v_independent_qa text := 'REPLACE_WITH_QA_SIGNOFF_REFERENCE';     -- where the independent QA sign-off for that commit is recorded (step 4)
  v_course constant uuid := 'a1e55000-0000-4000-8000-0000000000c1';
  v_module constant uuid := 'a1e55000-0000-4000-8000-00000000c1a1';
  v_owner_supplied constant text := current_setting('gai_release.approved_owner_id', true);
  v_owner_salt constant text := current_setting('gai_release.owner_approval_salt', true);
  v_owner_commitment constant text := '4106e5eba7d05493743fb7bdc16fa3066ad879399be3a977215e11a18461d953';
  v_instructor uuid;
  v_expected constant jsonb := '[{"id":"a1e55000-0000-4000-8000-00000000c101","position":0,"title":"Welcome and AI in Everyday Life","settings_md5":"32b2dd5cf5d9c241ae0e176100996b3e","updated_at":"2026-12-14T17:34:05.645941Z"},{"id":"a1e55000-0000-4000-8000-00000000c102","position":1,"title":"AI Versus Automation: Interactive Cases","settings_md5":"de92a34309c254da6b7ada201e478668","updated_at":"2026-12-15T07:12:07.351678Z"},{"id":"a1e55000-0000-4000-8000-00000000c103","position":2,"title":"What Is AI?","settings_md5":"5ed9b42f6343a64f055074b58c497fd3","updated_at":"2026-12-16T02:14:04.356068Z"},{"id":"a1e55000-0000-4000-8000-00000000c104","position":3,"title":"Three Types of Machine Learning","settings_md5":"baa1b47cf2775fcad64a1e4abf5a4b60","updated_at":"2026-12-16T02:14:04.633112Z"},{"id":"a1e55000-0000-4000-8000-00000000c105","position":4,"title":"Large Language Models and Hybrid Systems","settings_md5":"cbcece2abb42ccc0d15e4b6cc8332a0b","updated_at":"2026-12-16T04:33:52.895630Z"},{"id":"a1e55000-0000-4000-8000-00000000c106","position":5,"title":"Google Search and Predictive Systems","settings_md5":"9fbadce779c39b0d05aaea65935804db","updated_at":"2026-12-15T07:12:08.241865Z"}]'::jsonb;
  v_ids uuid[];
  v_bad uuid[];
  v_pre_lessons jsonb; v_post_lessons jsonb; v_pre_module jsonb; v_post_module jsonb;
  v_activation constant uuid := gen_random_uuid();
  v_ready boolean;
  n integer;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);
  PERFORM set_config('lock_timeout', '5s', true);

  IF v_served_release !~ '^[0-9a-f]{40}$' THEN
    RAISE EXCEPTION 'Set v_served_release to the full commit the published site was verified to serve.';
  END IF;
  IF v_independent_qa ~ '^REPLACE_' OR length(btrim(v_independent_qa)) < 8 THEN
    RAISE EXCEPTION 'Set v_independent_qa to the recorded independent QA sign-off for that commit.';
  END IF;

  -- Approved owner identity: supplied for this run only, and it must be the one the private approval record commits to.
  IF v_owner_supplied IS NULL OR v_owner_supplied !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'Approved owner identity was not supplied or is malformed; run this file as prepared by the protected release command.';
  END IF;
  IF v_owner_salt IS NULL OR v_owner_salt !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Owner approval salt was not supplied or is malformed; run this file as prepared by the protected release command.';
  END IF;
  IF encode(sha256(convert_to(v_owner_salt || ':' || v_owner_supplied, 'UTF8')), 'hex') <> v_owner_commitment THEN
    RAISE EXCEPTION 'Supplied owner identity conflicts with the private approval record; nothing was changed.';
  END IF;
  v_instructor := v_owner_supplied::uuid;

  -- Database readiness enforcement (runbook step 1) must already be live.
  IF to_regprocedure('public.course_has_deliverable_lesson(uuid)') IS NULL
     OR (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgenabled <> 'D'
           AND tgname IN ('enforce_course_publication_readiness', 'enforce_enrollment_readiness')) <> 2 THEN
    RAISE EXCEPTION 'Course readiness enforcement is not live; apply and verify it before any activation.';
  END IF;

  SELECT array_agg((e->>'id')::uuid ORDER BY (e->>'position')::integer) INTO v_ids FROM jsonb_array_elements(v_expected) e;
  IF cardinality(v_ids) <> 6 THEN RAISE EXCEPTION 'Approved lesson list must hold 6 ids.'; END IF;

  -- Hold the exact rows for the length of this statement so nothing changes between the checks and the writes.
  PERFORM 1 FROM public.courses WHERE id = v_course FOR SHARE;
  PERFORM 1 FROM public.modules WHERE course_id = v_course OR id = v_module FOR UPDATE;
  PERFORM 1 FROM public.content_items WHERE course_id = v_course OR module_id = v_module FOR UPDATE;

  IF NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = v_course AND c.published IS TRUE AND c.status = 'published'
                   AND c.instructor_id = v_instructor AND c.title = 'Understanding AI & Machine Learning') THEN
    RAISE EXCEPTION 'Course parent is not in the approved state (published, approved owner, stored title).';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.course_instructors r WHERE r.course_id = v_course AND r.user_id = v_instructor AND r.role = 'instructor') THEN
    RAISE EXCEPTION 'Approved instructor is not on the course roster.';
  END IF;

  IF (SELECT count(*) FROM public.modules m WHERE m.course_id = v_course) <> 1
     OR NOT EXISTS (SELECT 1 FROM public.modules m WHERE m.id = v_module AND m.course_id = v_course
                      AND m.published = false AND m.title = 'Understanding AI & Machine Learning') THEN
    RAISE EXCEPTION 'Section is not in the recorded pre-state (one unpublished section with the stored title).';
  END IF;

  SELECT array_agg(ci.id) INTO v_bad FROM public.content_items ci
   WHERE (ci.course_id = v_course OR ci.module_id = v_module) AND ci.id <> ALL (v_ids);
  IF v_bad IS NOT NULL THEN RAISE EXCEPTION 'Lessons outside the approved list exist in this course: %', v_bad; END IF;

  SELECT array_agg((e->>'id')::uuid) INTO v_bad FROM jsonb_array_elements(v_expected) e
   WHERE NOT EXISTS (
     SELECT 1 FROM public.content_items ci
      WHERE ci.id = (e->>'id')::uuid AND ci.course_id = v_course AND ci.module_id = v_module
        AND ci.type::text = 'page' AND ci.published = false
        AND ci.position = (e->>'position')::integer AND ci.title = e->>'title'
        AND md5(ci.settings::text) = e->>'settings_md5'
        AND ci.updated_at = (e->>'updated_at')::timestamptz);
  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'Lessons differ from the approved pre-state (changed, moved, missing or already published): %', v_bad;
  END IF;

  IF EXISTS (SELECT 1 FROM public.enrollments en WHERE en.course_id = v_course) THEN
    RAISE EXCEPTION 'Enrollments already exist for a held course; stop and review before activating.';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at, 'row_md5', md5(to_jsonb(ci)::text)) ORDER BY ci.position)
    INTO v_pre_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published, 'row_md5', md5(to_jsonb(m)::text))
    INTO v_pre_module FROM public.modules m WHERE m.id = v_module;

  -- Lessons first, section last: learners see a lesson only once its section is published.
  UPDATE public.content_items SET published = true
   WHERE id = ANY (v_ids) AND course_id = v_course AND module_id = v_module AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 6 THEN RAISE EXCEPTION 'Expected to publish 6 lessons, changed %.', n; END IF;

  UPDATE public.modules SET published = true WHERE id = v_module AND course_id = v_course AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'Expected to publish 1 section, changed %.', n; END IF;

  EXECUTE 'SELECT public.course_has_deliverable_lesson($1)' INTO v_ready USING v_course;
  IF v_ready IS NOT TRUE THEN RAISE EXCEPTION 'Course is still not deliverable after activation.'; END IF;
  IF (SELECT count(*) FROM public.content_items ci WHERE ci.course_id = v_course AND ci.published IS TRUE) <> 6 THEN
    RAISE EXCEPTION 'Published lesson count is not 6 after activation.';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at, 'row_md5', md5(to_jsonb(ci)::text)) ORDER BY ci.position)
    INTO v_post_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published, 'row_md5', md5(to_jsonb(m)::text))
    INTO v_post_module FROM public.modules m WHERE m.id = v_module;

  -- Reversible audit snapshot: the stored state before and after, keyed to this activation.
  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_values, new_values)
  VALUES (NULL, 'gai_course_activation', 'courses', v_course,
          jsonb_build_object('module', v_pre_module, 'lessons', v_pre_lessons),
          jsonb_build_object('activation_id', v_activation, 'manifest_version', 2,
                             'owner_approval_commitment', v_owner_commitment,
                             'served_release', v_served_release, 'independent_qa', btrim(v_independent_qa),
                             'module', v_post_module, 'lessons', v_post_lessons));

  RAISE NOTICE 'Activated % (activation %): 6 lessons and 1 section published.', v_course, v_activation;
END
$activation$;
