// ABOUTME: Catalog readiness rule: a stored Published flag lists a course only with a readable published section,
// ABOUTME: and a failed availability read hides courses instead of listing unverified ones.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fixture = vi.hoisted(() => ({
  rows: [] as { course_id: string }[],
  error: null as { message: string } | null,
  filters: [] as unknown[][],
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => {
    if (table !== 'modules') throw new Error(`Unexpected table ${table}`);
    const builder: any = {
      select: () => builder,
      eq: (...a: unknown[]) => { fixture.filters.push(['eq', ...a]); return builder; },
      in: (...a: unknown[]) => { fixture.filters.push(['in', ...a]); return builder; },
      then: (resolve: any, reject: any) => Promise.resolve({ data: fixture.rows, error: fixture.error }).then(resolve, reject),
    };
    return builder;
  } },
}));
import { filterCatalogReadyCourses } from '@/utils/catalogReadiness';

const courses = [{ id: 'empty-shell' }, { id: 'ready' }];

beforeEach(() => { fixture.rows = []; fixture.error = null; fixture.filters = []; });

describe('catalog readiness', () => {
  it('hides a published course whose sections are all unpublished', async () => {
    fixture.rows = [{ course_id: 'ready' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([{ id: 'ready' }]);
    expect(fixture.filters).toContainEqual(['eq', 'published', true]);
  });
  it('hides every course when no published section exists', async () => {
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
  });
  it('fails closed when availability cannot be read', async () => {
    fixture.rows = [{ course_id: 'ready' }, { course_id: 'empty-shell' }];
    fixture.error = { message: 'network' };
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
  });
});
