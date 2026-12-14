-- ABOUTME: PROPOSED (not applied) database enforcement for course publication and enrollment readiness.
-- ABOUTME: Apply only from the main project through db-migrate.yml after owner approval; rollback is at the end.
--
-- Status: review candidate. Not a migration file, not applied to the live database, not part of any draft change.
-- Recursion check: every function is SECURITY DEFINER with a fixed search_path and only READS modules, content_items,
-- course_instructors and courses; none writes a table or is called from a policy, so no RLS or trigger recursion.
-- Impact: course publish paths (admin Courses, course builder, any direct API write), learner self-enrollment,
-- public catalog readiness reads. Existing published rows are NOT changed; unpublishing and edits are never blocked.

-- 1. Readiness predicates (read-only).
CREATE OR REPLACE FUNCTION public.course_has_deliverable_lesson(p_course_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.content_items ci JOIN public.modules m ON m.id = ci.module_id
    WHERE m.course_id = p_course_id AND m.published = true AND ci.published = true
  );
$$;

CREATE OR REPLACE FUNCTION public.course_has_instructor(p_course_id uuid, p_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_owner IS NOT NULL OR EXISTS (SELECT 1 FROM public.course_instructors ci WHERE ci.course_id = p_course_id);
$$;

-- 2. Block a NEW transition to published without an instructor and a deliverable lesson.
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
  IF public.has_admin_access(auth.uid()) OR public.is_course_instructor(auth.uid(), NEW.course_id) THEN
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
REVOKE ALL ON FUNCTION public.course_has_deliverable_lesson(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.course_has_instructor(uuid, uuid) FROM PUBLIC;

-- ROLLBACK (run in this order to remove everything above):
-- DROP TRIGGER IF EXISTS enforce_enrollment_readiness ON public.enrollments;
-- DROP FUNCTION IF EXISTS public.enforce_enrollment_readiness();
-- DROP TRIGGER IF EXISTS enforce_course_publication_readiness ON public.courses;
-- DROP FUNCTION IF EXISTS public.enforce_course_publication_readiness();
-- DROP FUNCTION IF EXISTS public.catalog_ready_course_ids(uuid[]);
-- DROP FUNCTION IF EXISTS public.course_has_instructor(uuid, uuid);
-- DROP FUNCTION IF EXISTS public.course_has_deliverable_lesson(uuid);

-- OWNER-APPROVED DATA RECONCILIATION (separate step, NOT part of the schema change; record pre-state first):
-- Make the six held shells Draft/unavailable while preserving all content rows:
-- UPDATE public.courses SET published = false, status = 'draft', updated_at = now()
--  WHERE id IN ('a1e55000-0000-4000-8000-0000000000c1','a1e55000-0000-4000-8000-0000000000c2','a1e55000-0000-4000-8000-0000000000c3',
--               'a1e55000-0000-4000-8000-0000000000c4','a1e55000-0000-4000-8000-0000000000c5','a1e55000-0000-4000-8000-0000000000b2')
--    AND published = true;   -- expected: 6 rows
-- Rollback of that data step (restores the recorded 2026-12-14 pre-state exactly):
-- UPDATE public.courses SET published = true, status = 'published', updated_at = now() WHERE id IN (<same six ids>);
