// ABOUTME: Checks the archived, out-of-release-scope notes proposal's least-privilege and revision architecture without executing DDL.
// ABOUTME: Production policy behavior remains a required real-role check after main-project application.
import fs from 'node:fs';
import { expect, it } from 'vitest';
const sql = fs.readFileSync('docs/lms/archive/instructor-notes/lesson-instructor-notes-OLD.sql', 'utf8');
it('does not grant anonymous reads or authenticated direct writes', () => {
  expect(sql).toContain('GRANT SELECT ON TABLE public.lesson_instructor_notes TO authenticated');
  expect(sql).not.toMatch(/GRANT (?:ALL|INSERT|UPDATE|DELETE).*TO authenticated/);
  expect(sql).not.toMatch(/GRANT.*TO anon/);
  expect(sql).toContain('FOR SELECT TO authenticated');
});
it('removes the default table privileges before granting read alone', () => {
  // New public tables here start with every privilege for anon and authenticated; RLS does not cover TRUNCATE.
  const revoke = 'REVOKE ALL ON TABLE public.lesson_instructor_notes FROM PUBLIC, anon, authenticated;';
  expect(sql).toContain(revoke);
  expect(sql.indexOf('CREATE TABLE public.lesson_instructor_notes')).toBeLessThan(sql.indexOf(revoke));
  expect(sql.indexOf(revoke)).toBeLessThan(sql.indexOf('GRANT SELECT ON TABLE public.lesson_instructor_notes TO authenticated'));
  expect((sql.match(/GRANT [^;]*ON (?:TABLE )?public\.lesson_instructor_notes TO (?:anon|authenticated)/g) ?? [])).toHaveLength(1);
});
it('checks authenticated identity and exact course/lesson ownership and roster role', () => {
  expect(sql).toContain('auth.uid() IS NOT NULL');
  expect(sql).toContain('i.id = p_lesson_id AND c.id = p_course_id');
  expect(sql).toContain("ci.user_id = auth.uid() AND ci.role = 'instructor'");
  expect(sql).toContain("public.has_role(auth.uid(), 'admin'::public.app_role)");
  expect(sql).not.toContain("has_role(auth.uid(), 'instructor'");
  expect(sql).toContain("'Course staff access required' USING ERRCODE = '42501'");
});
it('makes exactly one initial or stale-revision writer win without self-updating triggers', () => {
  expect(sql).toContain('ON CONFLICT (lesson_id) DO NOTHING');
  expect(sql).toContain('n.revision = p_expected_revision');
  expect(sql).toContain("'Instructor notes conflict' USING ERRCODE = '40001'");
  const trigger = sql.split('CREATE FUNCTION public.validate_lesson_instructor_notes()')[1].split('CREATE FUNCTION public.read_lesson_instructor_notes')[0];
  expect(trigger).not.toMatch(/UPDATE public.lesson_instructor_notes|INSERT INTO public.lesson_instructor_notes/);
  expect(sql).toContain('Notes identity is immutable');
});
const rollback = fs.readFileSync('docs/lms/archive/instructor-notes/lesson-instructor-notes-rollback-OLD.sql', 'utf8');
it('ties every note to its own lesson and course so access cannot cross courses', () => {
  expect(sql).toContain('lesson_id uuid PRIMARY KEY REFERENCES public.content_items(id)');
  expect(sql).toContain('WHERE id = NEW.lesson_id AND course_id = NEW.course_id');
  expect(sql).toContain('WHERE n.course_id = p_course_id AND n.lesson_id = p_lesson_id AND n.revision = p_expected_revision');
  // Row ownership is the course roster, owner or admin: enrollment never grants access.
  expect(sql).not.toMatch(/enrollments/);
  expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
  expect((sql.match(/CREATE POLICY/g) ?? [])).toHaveLength(1);
});
it('authorizes before reading or writing and removes anonymous execution from every function', () => {
  for (const fn of ['read_lesson_instructor_notes', 'save_lesson_instructor_notes']) {
    const text = sql.split(`CREATE FUNCTION public.${fn}(`)[1].split('$$;')[0];
    expect(text.indexOf('can_access_lesson_instructor_notes')).toBeGreaterThan(-1);
    expect(text.indexOf('can_access_lesson_instructor_notes')).toBeLessThan(text.search(/SELECT to_jsonb|INSERT INTO|UPDATE public/));
  }
  // Default privileges grant EXECUTE to browser roles directly, so each function is reset before any explicit grant.
  expect((sql.match(/REVOKE ALL ON FUNCTION[^;]*FROM PUBLIC, anon, authenticated;/g) ?? [])).toHaveLength(4);
  expect(sql).not.toMatch(/GRANT EXECUTE[^;]*TO[^;]*\banon\b/);
  expect(sql).not.toMatch(/GRANT EXECUTE ON FUNCTION public\.validate_lesson_instructor_notes/);
  (sql.match(/SECURITY DEFINER[^\n]*/g) ?? []).forEach((line) => expect(line).toContain('SET search_path = public'));
});
it('rolls back by removing access while keeping every stored note', () => {
  expect(rollback).not.toMatch(/\b(?:DROP|DELETE|TRUNCATE)\b/);
  expect(rollback).toContain('REVOKE SELECT ON public.lesson_instructor_notes FROM authenticated');
});
