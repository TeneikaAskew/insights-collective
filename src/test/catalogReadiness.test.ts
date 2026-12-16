// ABOUTME: Catalog readiness rule: a stored Published flag lists a course only with a published lesson in a published
// ABOUTME: section (or, where that database check is not installed, a readable published section); failures hide courses.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ABSENT = { code: 'PGRST202', message: 'Could not find the function' };
const fixture = vi.hoisted(() => ({
  rows: [] as { course_id: string }[],
  error: null as { message: string } | null,
  filters: [] as unknown[][],
  rpc: { data: null as unknown, error: null as { code?: string; message: string } | null },
  rpcCalls: [] as unknown[][],
  moduleReads: 0,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (...a: unknown[]) => { fixture.rpcCalls.push(a); return Promise.resolve(fixture.rpc); },
    from: (table: string) => {
      if (table !== 'modules') throw new Error(`Unexpected table ${table}`);
      fixture.moduleReads += 1;
      const builder: any = {
        select: () => builder,
        eq: (...a: unknown[]) => { fixture.filters.push(['eq', ...a]); return builder; },
        in: (...a: unknown[]) => { fixture.filters.push(['in', ...a]); return builder; },
        then: (resolve: any, reject: any) => Promise.resolve({ data: fixture.rows, error: fixture.error }).then(resolve, reject),
      };
      return builder;
    },
  },
}));
import { filterCatalogReadyCourses, resetCatalogReadinessProbe } from '@/utils/catalogReadiness';

const courses = [{ id: 'empty-shell' }, { id: 'ready' }];

beforeEach(() => {
  fixture.rows = []; fixture.error = null; fixture.filters = []; fixture.rpcCalls = []; fixture.moduleReads = 0;
  fixture.rpc = { data: null, error: ABSENT };
  resetCatalogReadinessProbe();
});

describe('catalog readiness before the lesson-level check is installed', () => {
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
  it('accepts the Postgres "undefined function" code as not installed too', async () => {
    fixture.rpc = { data: null, error: { code: '42883', message: 'function does not exist' } };
    fixture.rows = [{ course_id: 'ready' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([{ id: 'ready' }]);
  });
  it('asks a database without the check once per page session', async () => {
    fixture.rows = [{ course_id: 'ready' }];
    await filterCatalogReadyCourses(courses);
    await filterCatalogReadyCourses(courses);
    expect(fixture.rpcCalls).toHaveLength(1);
    expect(fixture.moduleReads).toBe(2);
  });
});

describe('catalog readiness with the lesson-level check installed', () => {
  it('hides a Published course with a published section and no playable lesson', async () => {
    fixture.rpc = { data: ['ready'], error: null };
    fixture.rows = [{ course_id: 'ready' }, { course_id: 'empty-shell' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([{ id: 'ready' }]);
    expect(fixture.rpcCalls).toEqual([['catalog_ready_course_ids', { p_course_ids: ['empty-shell', 'ready'] }]]);
    expect(fixture.moduleReads).toBe(0);
  });
  it('hides every course when the database reports none ready', async () => {
    fixture.rpc = { data: [], error: null };
    fixture.rows = [{ course_id: 'ready' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
  });
  it('never lists an id the caller did not ask about', async () => {
    fixture.rpc = { data: ['ready', 'someone-elses-course'], error: null };
    expect(await filterCatalogReadyCourses(courses)).toEqual([{ id: 'ready' }]);
  });
  it.each([
    ['a denied call', { code: '42501', message: 'permission denied' }],
    ['a server failure', { code: 'XX000', message: 'internal' }],
    ['a network failure with no code', { message: 'Failed to fetch' }],
  ])('fails closed on %s instead of falling back to the weaker section check', async (_label, error) => {
    fixture.rpc = { data: null, error };
    fixture.rows = [{ course_id: 'ready' }, { course_id: 'empty-shell' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
    expect(fixture.moduleReads).toBe(0);
  });
  it('fails closed on an answer that is not a list', async () => {
    fixture.rpc = { data: null, error: null };
    fixture.rows = [{ course_id: 'ready' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
  });
  it('keeps using the lesson-level check after a failure, never downgrading for the session', async () => {
    fixture.rpc = { data: null, error: { code: '42501', message: 'permission denied' } };
    fixture.rows = [{ course_id: 'empty-shell' }];
    expect(await filterCatalogReadyCourses(courses)).toEqual([]);
    fixture.rpc = { data: ['ready'], error: null };
    expect(await filterCatalogReadyCourses(courses)).toEqual([{ id: 'ready' }]);
    expect(fixture.moduleReads).toBe(0);
  });
});
