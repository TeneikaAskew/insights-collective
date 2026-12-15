// ABOUTME: Checks the unapplied proposal's least-privilege and revision architecture without executing DDL.
// ABOUTME: Production policy behavior remains a required real-role check after main-project application.
import fs from 'node:fs';
import { expect, it } from 'vitest';
const sql = fs.readFileSync('docs/lms/proposals/lesson-instructor-notes.sql', 'utf8');
it('does not grant anonymous reads or authenticated direct writes', () => {
  expect(sql).toContain('GRANT SELECT ON public.lesson_instructor_notes TO authenticated');
  expect(sql).not.toMatch(/GRANT (?:ALL|INSERT|UPDATE|DELETE).*TO authenticated/);
  expect(sql).not.toMatch(/GRANT.*TO anon/);
  expect(sql).toContain('FOR SELECT TO authenticated');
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