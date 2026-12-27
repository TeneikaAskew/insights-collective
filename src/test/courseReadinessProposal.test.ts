// ABOUTME: Static review of the unapplied course readiness proposal: what it enforces, who may call it, and that it writes no data.
// ABOUTME: Live trigger behavior remains a required real-role check after the main-project application.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = fs.readFileSync('docs/lms/proposals/course-readiness-enforcement.sql', 'utf8');
const live = sql.split('\n').filter((line) => !line.trimStart().startsWith('--')).join('\n');
const body = (name: string) => live.split(`FUNCTION public.${name}(`)[1].split('$$;')[0];

describe('course readiness enforcement proposal', () => {
  it('blocks a new publication without an instructor or without a published lesson in a published section', () => {
    const publish = body('enforce_course_publication_readiness');
    expect(publish).toContain('NOT public.course_has_instructor(NEW.id, NEW.instructor_id)');
    expect(publish).toContain('NOT public.course_has_deliverable_lesson(NEW.id)');
    expect(body('course_has_deliverable_lesson')).toContain('m.published = true AND ci.published = true');
    // Both the section and the lesson must belong to the requested course, so a lesson filed under another course's section never counts.
    expect(body('course_has_deliverable_lesson')).toContain('m.course_id = p_course_id AND ci.course_id = p_course_id');
    expect(live).toContain('BEFORE INSERT OR UPDATE OF published ON public.courses');
  });

  it('counts a roster row toward publication only when its role is instructor', () => {
    const start = sql.indexOf('FUNCTION public.course_has_instructor');
    const body = sql.slice(start, sql.indexOf('$$;', start));
    expect(body).toMatch(/p_owner IS NOT NULL\s+OR EXISTS/);
    expect(body).toMatch(/ci\.course_id = p_course_id AND ci\.role = 'instructor'/);
  });

  it('counts a legacy course assignment toward publication only when its role is instructor', () => {
    const start = sql.indexOf('FUNCTION public.course_has_instructor');
    const body = sql.slice(start, sql.indexOf('$$;', start));
    expect(body).toMatch(/FROM public\.course_assignments ca\s+WHERE ca\.course_id = p_course_id AND ca\.role = 'instructor'/);
  });

  it('is the file main carries as the readiness migration', () => {
    expect(fs.readFileSync('supabase/migrations/20261216050000_course_readiness_enforcement.sql', 'utf8')).toBe(sql);
    expect(fs.readFileSync('supabase/migrations/20261216050100_lesson_instructor_notes.sql', 'utf8'))
      .toBe(fs.readFileSync('docs/lms/proposals/lesson-instructor-notes.sql', 'utf8'));
  });

  it('never blocks unpublishing or editing an already published course', () => {
    expect(body('enforce_course_publication_readiness')).toContain("NEW.published IS TRUE AND (TG_OP = 'INSERT' OR OLD.published IS DISTINCT FROM true)");
  });

  it('holds learner self-enrollment in an unpublished or empty course', () => {
    const enroll = body('enforce_enrollment_readiness');
    expect(enroll).toContain('c.published = true');
    expect(enroll).toContain('NOT public.course_has_deliverable_lesson(NEW.course_id)');
    expect(live).toContain('BEFORE INSERT ON public.enrollments');
  });

  it('keeps enrolled learners, course staff and trusted server jobs working', () => {
    const enroll = body('enforce_enrollment_readiness');
    expect(enroll).toContain('e.user_id = NEW.user_id AND e.course_id = NEW.course_id');
    expect(enroll).toContain("ci.user_id = auth.uid() AND ci.role = 'instructor'");
    expect(enroll).toContain("auth.role(), '') = 'service_role'");
    // The existing-enrollment exemption must come before any rejection.
    expect(enroll.indexOf('e.user_id = NEW.user_id')).toBeLessThan(enroll.indexOf('RAISE EXCEPTION'));
    expect(live).not.toMatch(/(?:UPDATE|DELETE) (?:ON )?public\.enrollments|BEFORE (?:UPDATE|DELETE)[^;]*ON public\.enrollments/);
  });

  it('changes no policy, table or stored row', () => {
    expect(live).not.toMatch(/\b(?:CREATE|ALTER|DROP) POLICY\b/);
    expect(live).not.toMatch(/\b(?:ALTER|DROP|CREATE) TABLE\b|DISABLE ROW LEVEL SECURITY/);
    expect(live).not.toMatch(/^\s*(?:UPDATE|DELETE FROM|INSERT INTO|TRUNCATE)\b/m);
  });

  it('exposes only the id-returning catalog function to browser roles', () => {
    const grants = live.split('\n').filter((line) => /^GRANT /.test(line));
    expect(grants).toEqual(['GRANT EXECUTE ON FUNCTION public.catalog_ready_course_ids(uuid[]) TO anon, authenticated;']);
    expect(live).toContain('RETURNS SETOF uuid');
    // Default privileges grant EXECUTE to anon and authenticated directly, so PUBLIC alone is not enough.
    for (const fn of ['course_has_deliverable_lesson(uuid)', 'course_has_instructor(uuid, uuid)', 'enforce_course_publication_readiness()', 'enforce_enrollment_readiness()']) {
      expect(live).toContain(`REVOKE ALL ON FUNCTION public.${fn} FROM PUBLIC, anon, authenticated;`);
    }
  });

  it('pins the search path of every security-definer function', () => {
    const definers = live.match(/SECURITY DEFINER[^\n]*/g) ?? [];
    expect(definers).toHaveLength(5);
    definers.forEach((line) => expect(line).toContain('SET search_path = public'));
  });

  it('ships a complete rollback and does not unpublish the intentionally published courses', () => {
    for (const object of ['TRIGGER IF EXISTS enforce_enrollment_readiness', 'TRIGGER IF EXISTS enforce_course_publication_readiness', 'FUNCTION IF EXISTS public.catalog_ready_course_ids(uuid[])', 'FUNCTION IF EXISTS public.course_has_instructor(uuid, uuid)', 'FUNCTION IF EXISTS public.course_has_deliverable_lesson(uuid)']) {
      expect(sql).toContain(`-- DROP ${object}`);
    }
    expect(sql).not.toMatch(/published = false/);
  });
});
