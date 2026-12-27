// ABOUTME: Exercises honest failures and exact revision arguments for the staff-notes service.
// ABOUTME: RPCs are mocked here; live authorization requires the main-project schema and role QA.
import { beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: f.rpc } }));
import { EMPTY_INSTRUCTOR_NOTES, INSTRUCTOR_NOTES_CONFLICT, readInstructorNotes, saveInstructorNotes } from '@/services/instructorNotesService';
// A value returned from beforeEach runs as teardown, so the mock itself must not be returned.
beforeEach(() => { f.rpc.mockReset(); });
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
// A stand-in for the proposed compare-and-swap writer: the first save from a revision wins, later ones conflict.
function casServer() {
  let stored: { revision: number; teaching_notes: string } | null = null;
  return async (_name: string, args: { p_expected_revision: number; p_notes: { teaching_notes: string } }) => {
    await Promise.resolve();
    if ((stored?.revision ?? 0) !== args.p_expected_revision) return { data: null, error: { code: '40001' } };
    stored = { revision: args.p_expected_revision + 1, teaching_notes: args.p_notes.teaching_notes };
    return { data: { ...EMPTY_INSTRUCTOR_NOTES, ...stored, course_id: 'course', lesson_id: 'lesson' }, error: null };
  };
}
it.each([0, 4])('lets exactly one of two simultaneous saves from revision %i win', async (revision) => {
  const server = casServer();
  for (let r = 0; r < revision; r += 1) await server('save', { p_expected_revision: r, p_notes: { teaching_notes: 'seed' } });
  f.rpc.mockImplementation(server);
  const results = await Promise.allSettled(['A', 'B'].map((who) => saveInstructorNotes('course', 'lesson', revision, { ...EMPTY_INSTRUCTOR_NOTES, teaching_notes: who })));
  const won = results.filter((r) => r.status === 'fulfilled') as PromiseFulfilledResult<{ revision: number; teaching_notes: string }>[];
  const lost = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
  expect(won).toHaveLength(1);
  expect(won[0].value.revision).toBe(revision + 1);
  expect(won[0].value.teaching_notes).toBe('A');
  expect(lost).toHaveLength(1);
  expect(lost[0].reason.message).toBe(INSTRUCTOR_NOTES_CONFLICT);
  expect(f.rpc).toHaveBeenCalledTimes(2);
});
it.each(['ordinary learner', 'unrelated instructor', 'anonymous visitor'])('never returns notes or reports a save for a denied %s', async () => {
  f.rpc.mockResolvedValue({ data: null, error: { code: '42501' } });
  await expect(readInstructorNotes('course', 'lesson')).rejects.toThrow('assigned instructors');
  await expect(saveInstructorNotes('course', 'lesson', 0, EMPTY_INSTRUCTOR_NOTES)).rejects.toThrow('assigned instructors');
});

const saved = { ...EMPTY_INSTRUCTOR_NOTES, revision: 1, course_id: 'course', lesson_id: 'lesson' };
it.each([
  ['another lesson', { ...saved, lesson_id: 'other-lesson' }],
  ['another course', { ...saved, course_id: 'other-course' }],
  ['no revision', { ...saved, revision: undefined }],
  ['a field that is not text', { ...saved, teaching_notes: null }],
])('refuses a read answer for %s instead of showing it as this lesson\'s notes', async (_label, row) => {
  f.rpc.mockResolvedValue({ data: row, error: null });
  await expect(readInstructorNotes('course', 'lesson')).rejects.toThrow('Could not confirm');
});
it('refuses a save answer whose revision did not advance', async () => {
  f.rpc.mockResolvedValue({ data: { ...saved, revision: 2 }, error: null });
  await expect(saveInstructorNotes('course', 'lesson', 2, EMPTY_INSTRUCTOR_NOTES)).rejects.toThrow('Could not confirm');
});
it.each([
  ['an unknown server error', { code: 'XX000', message: 'boom' }],
  ['a network failure', { message: 'Failed to fetch' }],
])('keeps the draft and reports %s without retrying or storing elsewhere', async (_label, error) => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem');
  f.rpc.mockResolvedValue({ data: null, error });
  await expect(saveInstructorNotes('course', 'lesson', 1, EMPTY_INSTRUCTOR_NOTES)).rejects.toThrow('Your draft remains here');
  expect(f.rpc).toHaveBeenCalledTimes(1);
  expect(setItem).not.toHaveBeenCalled();
  setItem.mockRestore();
});
