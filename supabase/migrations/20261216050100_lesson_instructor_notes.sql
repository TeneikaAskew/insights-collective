-- ABOUTME: Proposed additive staff-notes schema for the main project, never applied from a draft.
-- ABOUTME: Notes use independent authorization and atomic revisions, not learner settings or global instructor status.
BEGIN;

CREATE TABLE public.lesson_instructor_notes (
  lesson_id uuid PRIMARY KEY REFERENCES public.content_items(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  teaching_notes text NOT NULL DEFAULT '',
  source_references text NOT NULL DEFAULT '',
  discussion_prompts text NOT NULL DEFAULT '',
  demo_steps text NOT NULL DEFAULT '',
  timing text NOT NULL DEFAULT '',
  revision integer NOT NULL DEFAULT 1,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- The hosted project grants default public-schema privileges directly to browser
-- roles. Reset all inherited/direct privileges before enabling a deliberately
-- narrow, RLS-filtered staff read path. Mutations are exclusively through RPC.
REVOKE ALL ON TABLE public.lesson_instructor_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.lesson_instructor_notes TO authenticated;
GRANT ALL ON public.lesson_instructor_notes TO service_role;
ALTER TABLE public.lesson_instructor_notes ENABLE ROW LEVEL SECURITY;

-- Do not delegate to is_course_instructor: its live definition does not check course_instructors.
CREATE FUNCTION public.can_access_lesson_instructor_notes(p_course_id uuid, p_lesson_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.content_items i JOIN public.courses c ON c.id = i.course_id
    WHERE i.id = p_lesson_id AND c.id = p_course_id AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR c.instructor_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.course_instructors ci
        WHERE ci.course_id = c.id AND ci.user_id = auth.uid() AND ci.role = 'instructor')
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_access_lesson_instructor_notes(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_lesson_instructor_notes(uuid, uuid) TO authenticated, service_role;
CREATE POLICY staff_read_lesson_notes ON public.lesson_instructor_notes
  FOR SELECT TO authenticated
  USING (public.can_access_lesson_instructor_notes(course_id, lesson_id));
CREATE INDEX lesson_instructor_notes_course_idx ON public.lesson_instructor_notes(course_id);

CREATE FUNCTION public.validate_lesson_instructor_notes()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.content_items WHERE id = NEW.lesson_id AND course_id = NEW.course_id) THEN
    RAISE EXCEPTION 'Lesson does not belong to course' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.lesson_id <> OLD.lesson_id OR NEW.course_id <> OLD.course_id) THEN
    RAISE EXCEPTION 'Notes identity is immutable' USING ERRCODE = '23514';
  END IF;
  IF NEW.revision < 1 OR greatest(length(NEW.teaching_notes), length(NEW.source_references),
      length(NEW.discussion_prompts), length(NEW.demo_steps), length(NEW.timing)) > 20000 THEN
    RAISE EXCEPTION 'Invalid notes size or revision' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_lesson_instructor_notes() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER validate_lesson_instructor_notes BEFORE INSERT OR UPDATE ON public.lesson_instructor_notes
  FOR EACH ROW EXECUTE FUNCTION public.validate_lesson_instructor_notes();

CREATE FUNCTION public.read_lesson_instructor_notes(p_course_id uuid, p_lesson_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.can_access_lesson_instructor_notes(p_course_id, p_lesson_id) THEN
    RAISE EXCEPTION 'Course staff access required' USING ERRCODE = '42501';
  END IF;
  SELECT to_jsonb(n) INTO result FROM public.lesson_instructor_notes n
    WHERE n.course_id = p_course_id AND n.lesson_id = p_lesson_id;
  RETURN coalesce(result, jsonb_build_object('course_id', p_course_id, 'lesson_id', p_lesson_id,
    'teaching_notes', '', 'source_references', '', 'discussion_prompts', '', 'demo_steps', '', 'timing', '', 'revision', 0));
END;
$$;
REVOKE ALL ON FUNCTION public.read_lesson_instructor_notes(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.read_lesson_instructor_notes(uuid, uuid) TO authenticated, service_role;

CREATE FUNCTION public.save_lesson_instructor_notes(p_course_id uuid, p_lesson_id uuid, p_expected_revision integer, p_notes jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb; field text;
BEGIN
  IF NOT public.can_access_lesson_instructor_notes(p_course_id, p_lesson_id) THEN
    RAISE EXCEPTION 'Course staff access required' USING ERRCODE = '42501';
  END IF;
  IF p_expected_revision IS NULL OR p_expected_revision < 0 OR p_expected_revision >= 2147483647
     OR p_notes IS NULL OR jsonb_typeof(p_notes) <> 'object' THEN
    RAISE EXCEPTION 'Invalid notes revision or payload' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_notes)) <> 5 THEN
    RAISE EXCEPTION 'Exactly five notes fields required' USING ERRCODE = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['teaching_notes', 'source_references', 'discussion_prompts', 'demo_steps', 'timing'] LOOP
    IF jsonb_typeof(p_notes->field) IS DISTINCT FROM 'string' OR length(p_notes->>field) > 20000 THEN
      RAISE EXCEPTION 'Invalid notes field' USING ERRCODE = '22023';
    END IF;
  END LOOP;
  IF p_expected_revision = 0 THEN
    INSERT INTO public.lesson_instructor_notes (course_id, lesson_id, teaching_notes, source_references, discussion_prompts, demo_steps, timing, updated_by)
    VALUES (p_course_id, p_lesson_id, p_notes->>'teaching_notes', p_notes->>'source_references', p_notes->>'discussion_prompts', p_notes->>'demo_steps', p_notes->>'timing', auth.uid())
    ON CONFLICT (lesson_id) DO NOTHING RETURNING to_jsonb(lesson_instructor_notes) INTO result;
  ELSE
    UPDATE public.lesson_instructor_notes n SET teaching_notes = p_notes->>'teaching_notes',
      source_references = p_notes->>'source_references', discussion_prompts = p_notes->>'discussion_prompts',
      demo_steps = p_notes->>'demo_steps', timing = p_notes->>'timing', revision = n.revision + 1,
      updated_by = auth.uid(), updated_at = clock_timestamp()
    WHERE n.course_id = p_course_id AND n.lesson_id = p_lesson_id AND n.revision = p_expected_revision
    RETURNING to_jsonb(n) INTO result;
  END IF;
  IF result IS NULL THEN RAISE EXCEPTION 'Instructor notes conflict' USING ERRCODE = '40001'; END IF;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.save_lesson_instructor_notes(uuid, uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_lesson_instructor_notes(uuid, uuid, integer, jsonb) TO authenticated, service_role;
COMMIT;