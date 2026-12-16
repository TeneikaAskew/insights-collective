// ABOUTME: Public catalog readiness: a stored Published flag alone does not list a course; it also needs a published
// ABOUTME: lesson in a published section (or, before that check is installed, a published section). Failures hide courses.
import { supabase } from '@/integrations/supabase/client';
import { createLogger } from '@/utils/logger';

const logger = createLogger('catalogReadiness');

// PostgREST and Postgres codes for "this function is not installed here".
const AGGREGATE_ABSENT = ['PGRST202', '42883'];
// Remembered for the page session so a database without the function is asked once, not on every list.
let aggregateAbsent = false;
/** Test hook: forget whether the lesson-level check was found to be absent. */
export function resetCatalogReadinessProbe(): void { aggregateAbsent = false; }

async function readableSectionCourseIds(ids: string[]): Promise<Set<string> | null> {
  const { data, error } = await supabase
    .from('modules')
    .select('course_id')
    .eq('published', true)
    .in('course_id', ids);
  if (error) {
    logger.warn('Could not verify course availability; hiding unverified courses:', error);
    return null;
  }
  return new Set((data ?? []).map((m) => m.course_id));
}

/**
 * Keep only courses that are ready for the public catalog, for anonymous and signed-in visitors alike.
 *
 * Where the database offers `catalog_ready_course_ids`, readiness is a published lesson inside a
 * published section. Public visitors cannot read lesson rows themselves (content_items is
 * enrollment-scoped), so where that function is not installed the strongest signal the browser can
 * verify is a published section. Every other failed or malformed answer hides the courses; a denied
 * or broken lesson-level check never falls back to the weaker section check.
 */
export async function filterCatalogReadyCourses<T extends { id: string }>(courses: T[]): Promise<T[]> {
  if (courses.length === 0) return courses;
  const ids = courses.map((c) => c.id);

  if (!aggregateAbsent) {
    const aggregate = await supabase.rpc('catalog_ready_course_ids' as never, { p_course_ids: ids } as never);
    const error = aggregate?.error as { code?: string } | null | undefined;
    if (!error) {
      if (!Array.isArray(aggregate?.data)) {
        logger.warn('Course availability answer was not a list; hiding unverified courses');
        return [];
      }
      const ready = new Set(aggregate.data as unknown as string[]);
      return courses.filter((c) => ready.has(c.id));
    }
    if (!AGGREGATE_ABSENT.includes(error.code ?? '')) {
      logger.warn('Could not verify course availability; hiding unverified courses:', error);
      return [];
    }
    aggregateAbsent = true;
  }

  const ready = await readableSectionCourseIds(ids);
  return ready ? courses.filter((c) => ready.has(c.id)) : [];
}
