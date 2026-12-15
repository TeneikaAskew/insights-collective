// ABOUTME: Exercises honest failures and exact revision arguments for the staff-notes service.
// ABOUTME: RPCs are mocked here; live authorization requires the main-project schema and role QA.
import { beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: f.rpc } }));
import { EMPTY_INSTRUCTOR_NOTES, INSTRUCTOR_NOTES_CONFLICT, readInstructorNotes, saveInstructorNotes } from '@/services/instructorNotesService';
beforeEach(() => f.rpc.mockReset());
it('fails closed when the main-project schema is missing', async () => {
  f.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202' } });
  await expect(readInstructorNotes('course', 'lesson')).rejects.toThrow('approved main-project setup');
  expect(f.rpc).toHaveBeenCalledTimes(1);
});
it('reports server denial instead of interpreting it as empty notes', async () => {
  f.rpc.mockResolvedValue({ data: null, error: { code: '42501' } });
  await expect(readInstructorNotes('course', 'lesson')).rejects.toThrow('assigned instructors');
});
it('sends the loaded course, lesson and revision to the guarded writer', async () => {
  const row = { ...EMPTY_INSTRUCTOR_NOTES, revision: 3, course_id: 'course', lesson_id: 'lesson' };
  f.rpc.mockResolvedValue({ data: row, error: null });
  expect(await saveInstructorNotes('course', 'lesson', 2, EMPTY_INSTRUCTOR_NOTES)).toEqual(row);
  expect(f.rpc).toHaveBeenCalledWith('save_lesson_instructor_notes', { p_course_id: 'course', p_lesson_id: 'lesson', p_expected_revision: 2, p_notes: EMPTY_INSTRUCTOR_NOTES });
});
it('does not silently overwrite a revision conflict', async () => {
  f.rpc.mockResolvedValue({ data: null, error: { code: '40001' } });
  await expect(saveInstructorNotes('course', 'lesson', 1, EMPTY_INSTRUCTOR_NOTES)).rejects.toThrow(INSTRUCTOR_NOTES_CONFLICT);
  expect(f.rpc).toHaveBeenCalledTimes(1);
});
it('rejects an unknown revision before contacting the server', async () => {
  await expect(saveInstructorNotes('course', 'lesson', NaN, EMPTY_INSTRUCTOR_NOTES)).rejects.toThrow('Reload');
  expect(f.rpc).not.toHaveBeenCalled();
});
it('rejects oversized fields before contacting the server', async () => {
  await expect(saveInstructorNotes('course', 'lesson', 0, { ...EMPTY_INSTRUCTOR_NOTES, teaching_notes: 'x'.repeat(20001) })).rejects.toThrow('20,000');
  expect(f.rpc).not.toHaveBeenCalled();
});