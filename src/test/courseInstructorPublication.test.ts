// ABOUTME: Covers instructor requirements shared by admin and builder publication.
// ABOUTME: Uses isolated query responses and proves rejected publication performs no write.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fixture = vi.hoisted(() => ({
  owner: null as string | null,
  assignments: [] as { user_id: string }[],
  readError: null as { message: string } | null,
  updateError: null as { message: string } | null,
  saved: { id: 'course-1', published: true } as any,
  update: vi.fn(),
  curriculum: true,
  lessons: true,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => {
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      in: () => builder,
      then: (resolve: any, reject: any) => Promise.resolve({ data: fixture.curriculum ? [{ id: 'section' }] : [], error: fixture.readError }).then(resolve, reject),
      limit: async () => ({ data: table === 'content_items' ? fixture.lessons ? [{ id: 'lesson' }] : [] : fixture.assignments, error: fixture.readError }),
      single: async () => ({ data: { instructor_id: fixture.owner }, error: fixture.readError }),
      update: (patch: any) => { fixture.update(patch); return builder; },
      maybeSingle: async () => ({ data: fixture.saved, error: fixture.updateError }),
    };
    if (!['courses', 'course_instructors', 'modules', 'content_items'].includes(table)) throw new Error('Unexpected table');
    return builder;
  } },
}));
import { INSTRUCTOR_REQUIRED, publishAssignedCourse, requireCourseInstructor, updateCourse, publishPatch } from '@/utils/coursePublish';

beforeEach(() => {
  fixture.owner = null;
  fixture.assignments = [];
  fixture.readError = null;
  fixture.updateError = null;
  fixture.saved = { id: 'course-1', published: true };
  fixture.update.mockClear();
  fixture.curriculum = true;
  fixture.lessons = true;
});

describe('Course instructor publication requirement', () => {
  it('rejects publishing without a primary or assigned instructor, with no write', async () => {
    expect(await publishAssignedCourse('course-1')).toEqual({ ok: false, error: INSTRUCTOR_REQUIRED });
    expect(fixture.update).not.toHaveBeenCalled();
  });
  it('allows publishing with a persisted primary instructor', async () => {
    fixture.owner = 'instructor-1';
    expect((await publishAssignedCourse('course-1')).ok).toBe(true);
    expect(fixture.update).toHaveBeenCalledWith(expect.objectContaining(publishPatch(true)));
  });
  it('rejects an assigned shell with no published lesson in a published section', async () => {
    fixture.owner = 'instructor-1';
    fixture.curriculum = false;
    expect((await publishAssignedCourse('course-1')).ok).toBe(false);
    expect(fixture.update).not.toHaveBeenCalled();
  });
  it('rejects an assigned course with published sections but no published lessons', async () => {
    fixture.owner = 'instructor-1';
    fixture.lessons = false;
    expect((await publishAssignedCourse('course-1')).ok).toBe(false);
    expect(fixture.update).not.toHaveBeenCalled();
  });
  it('allows an instructor assigned through the Instructors screen', async () => {
    fixture.assignments = [{ user_id: 'instructor-1' }];
    expect((await publishAssignedCourse('course-1')).ok).toBe(true);
  });
  it('rejects when an assignment has been removed since the list loaded', async () => {
    fixture.owner = 'instructor-1';
    await requireCourseInstructor('course-1');
    fixture.owner = null;
    expect((await publishAssignedCourse('course-1')).ok).toBe(false);
    expect(fixture.update).not.toHaveBeenCalled();
  });
  it('fails closed when assignment verification errors', async () => {
    fixture.readError = { message: 'Permission denied' };
    expect(await publishAssignedCourse('course-1')).toEqual({ ok: false, error: 'Permission denied' });
    expect(fixture.update).not.toHaveBeenCalled();
  });
  it('rejects an unassigned published form submission but allows an unassigned draft', async () => {
    await expect(requireCourseInstructor(undefined, null)).rejects.toThrow(INSTRUCTOR_REQUIRED);
    await expect(requireCourseInstructor(undefined, 'instructor-1')).resolves.toBeUndefined();
  });
  it('does not reuse the stored owner when a form explicitly removes that owner', async () => {
    fixture.owner = 'instructor-1';
    await expect(requireCourseInstructor('course-1', null)).rejects.toThrow(INSTRUCTOR_REQUIRED);
  });
  it('allows unpublishing without an instructor', async () => {
    fixture.saved = { id: 'course-1', published: false };
    expect((await updateCourse('course-1', publishPatch(false))).ok).toBe(true);
    expect(fixture.update).toHaveBeenCalledWith(expect.objectContaining(publishPatch(false)));
  });
  it('does not report success for a zero-row publication update', async () => {
    fixture.owner = 'instructor-1';
    fixture.saved = null;
    expect((await publishAssignedCourse('course-1')).ok).toBe(false);
  });
});