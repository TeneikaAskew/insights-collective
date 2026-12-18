// ABOUTME: Every combination of instructor, published section and published lesson against the shared publication guard.
// ABOUTME: Uses isolated query responses; only the fully ready combination may write a published course.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ owner: null as string | null, roster: false, section: false, lesson: false, update: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => {
    const b: any = {
      select: () => b, eq: () => b, in: () => b,
      then: (resolve: any, reject: any) => Promise.resolve({ data: f.section ? [{ id: 'section' }] : [], error: null }).then(resolve, reject),
      limit: async () => ({ data: table === 'content_items' ? (f.lesson ? [{ id: 'lesson' }] : []) : (f.roster ? [{ user_id: 'roster-instructor' }] : []), error: null }),
      single: async () => ({ data: { instructor_id: f.owner }, error: null }),
      update: (patch: any) => { f.update(patch); return b; },
      maybeSingle: async () => ({ data: { id: 'course', published: true }, error: null }),
    };
    return b;
  } },
}));
import { CURRICULUM_REQUIRED, INSTRUCTOR_REQUIRED, publishAssignedCourse, publishReadinessIssues } from '@/utils/coursePublish';

beforeEach(() => { f.owner = null; f.roster = false; f.section = false; f.lesson = false; f.update.mockClear(); });

const bools = [false, true];
const cases = bools.flatMap((owner) => bools.flatMap((roster) => bools.flatMap((section) => bools.map((lesson) => ({ owner, roster, section, lesson })))));

describe('publication readiness matrix', () => {
  it.each(cases)('owner=$owner roster=$roster section=$section lesson=$lesson', async ({ owner, roster, section, lesson }) => {
    Object.assign(f, { owner: owner ? 'owner' : null, roster, section, lesson });
    const result = await publishAssignedCourse('course');
    const instructor = owner || roster;
    const ready = instructor && section && lesson;
    expect(result.ok).toBe(ready);
    expect(f.update).toHaveBeenCalledTimes(ready ? 1 : 0);
    if (!ready) expect((result as { error: string }).error).toBe(instructor ? CURRICULUM_REQUIRED : INSTRUCTOR_REQUIRED);
  });

  it('treats an assigned, published parent with an unpublished section and unpublished lessons as not ready', () => {
    const imported = [{ published: false, items: Array.from({ length: 7 }, () => ({ published: false })) }];
    expect(publishReadinessIssues({ title: 'Imported course' }, imported)).toHaveLength(1);
    // Publishing the lessons alone, or the section alone, is still not deliverable.
    expect(publishReadinessIssues({ title: 'x' }, [{ published: false, items: [{ published: true }] }])).toHaveLength(1);
    expect(publishReadinessIssues({ title: 'x' }, [{ published: true, items: [{ published: false }] }])).toHaveLength(1);
    expect(publishReadinessIssues({ title: 'x' }, [{ published: true, items: [{ published: true }] }])).toEqual([]);
  });
});
