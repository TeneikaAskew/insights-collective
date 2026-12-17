-- ABOUTME: PROPOSED (not applied) database enforcement for course publication and enrollment readiness.
-- ABOUTME: Apply only from the main project through db-migrate.yml after owner approval; rollback is at the end.
--
-- Status: draft migration for review; not applied to the live database.
-- Recursion check: every function is SECURITY DEFINER with a fixed search_path and only READS modules, content_items,
-- course_instructors, course_assignments and courses; none writes a table or is called from a policy, so no RLS or trigger recursion.
-- Impact: course publish paths (admin Courses, course builder, any direct API write), learner self-enrollment,
-- public catalog readiness reads. Existing published rows are NOT changed; unpublishing and edits are never blocked.

-- 1. Readiness predicates (read-only).
CREATE OR REPLACE FUNCTION public.course_has_deliverable_lesson(p_course_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.content_items ci JOIN public.modules m ON m.id = ci.module_id
    WHERE m.course_id = p_course_id AND ci.course_id = p_course_id
      AND m.published = true AND ci.published = true
  );
$$;

CREATE OR REPLACE FUNCTION public.course_has_instructor(p_course_id uuid, p_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_owner IS NOT NULL
    OR EXISTS (SELECT 1 FROM public.course_instructors ci
      WHERE ci.course_id = p_course_id AND ci.role = 'instructor')
    OR EXISTS (SELECT 1 FROM public.course_assignments ca
      WHERE ca.course_id = p_course_id AND ca.role = 'instructor');
$$;

-- 2. Block a NEW transition to published without an instructor and a deliverable lesson.
-- Fresh course seeders must insert as unpublished, then publish only after a module
-- and lesson are already published; never create a published parent before its children.
CREATE OR REPLACE FUNCTION public.enforce_course_publication_readiness()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.published IS TRUE AND (TG_OP = 'INSERT' OR OLD.published IS DISTINCT FROM true) THEN
    IF NOT public.course_has_instructor(NEW.id, NEW.instructor_id) THEN
      RAISE EXCEPTION 'Assign an instructor before publishing this course.' USING ERRCODE = 'check_violation';
    END IF;
    IF NOT public.course_has_deliverable_lesson(NEW.id) THEN
      RAISE EXCEPTION 'Publish at least one lesson inside a published section before publishing this course.' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_course_publication_readiness ON public.courses;
CREATE TRIGGER enforce_course_publication_readiness
  BEFORE INSERT OR UPDATE OF published ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.enforce_course_publication_readiness();

-- 3. Learner self-enrollment only into a published course with a deliverable lesson (staff are unaffected).
CREATE OR REPLACE FUNCTION public.enforce_enrollment_readiness()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Trusted server-side jobs use the service role; browser sessions never carry that role.
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  -- Saving an enrollment that already exists (upsert) is not a new enrollment; enrolled learners are never blocked.
  IF EXISTS (SELECT 1 FROM public.enrollments e WHERE e.user_id = NEW.user_id AND e.course_id = NEW.course_id) THEN
    RETURN NEW;
  END IF;
  -- is_course_instructor reads the course owner and course_assignments only, so the instructor roster is checked here too.
  IF public.has_admin_access(auth.uid()) OR public.is_course_instructor(auth.uid(), NEW.course_id)
     OR EXISTS (SELECT 1 FROM public.course_instructors ci
                WHERE ci.course_id = NEW.course_id AND ci.user_id = auth.uid() AND ci.role = 'instructor') THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = NEW.course_id AND c.published = true)
     OR NOT public.course_has_deliverable_lesson(NEW.course_id) THEN
    RAISE EXCEPTION 'This course is not available for enrollment yet.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_enrollment_readiness ON public.enrollments;
CREATE TRIGGER enforce_enrollment_readiness
  BEFORE INSERT ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_enrollment_readiness();

-- 4. Public lesson-level catalog readiness (returns only ids of ready published courses; no lesson data).
CREATE OR REPLACE FUNCTION public.catalog_ready_course_ids(p_course_ids uuid[])
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id FROM public.courses c
  WHERE c.id = ANY (p_course_ids) AND c.published = true AND public.course_has_deliverable_lesson(c.id);
$$;
REVOKE ALL ON FUNCTION public.catalog_ready_course_ids(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.catalog_ready_course_ids(uuid[]) TO anon, authenticated;
-- This project's default privileges grant EXECUTE on new public functions to anon and authenticated directly,
-- so revoking from PUBLIC alone would leave the helpers callable through the API.
REVOKE ALL ON FUNCTION public.course_has_deliverable_lesson(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.course_has_instructor(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_course_publication_readiness() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_enrollment_readiness() FROM PUBLIC, anon, authenticated;

-- ROLLBACK (run in this order to remove everything above):
-- DROP TRIGGER IF EXISTS enforce_enrollment_readiness ON public.enrollments;
-- DROP FUNCTION IF EXISTS public.enforce_enrollment_readiness();
-- DROP TRIGGER IF EXISTS enforce_course_publication_readiness ON public.courses;
-- DROP FUNCTION IF EXISTS public.enforce_course_publication_readiness();
-- DROP FUNCTION IF EXISTS public.catalog_ready_course_ids(uuid[]);
-- DROP FUNCTION IF EXISTS public.course_has_instructor(uuid, uuid);
-- DROP FUNCTION IF EXISTS public.course_has_deliverable_lesson(uuid);

-- DATA: this schema change writes no course, section, lesson, enrollment or progress row.
-- The owner intentionally published the six imported course parents, so they are NOT set back to Draft.
-- Section and lesson activation is a separate, owner-approved, exact-ID step recorded in
-- docs/lms/main-project-release-runbook.md and runs only after every release gate passes.