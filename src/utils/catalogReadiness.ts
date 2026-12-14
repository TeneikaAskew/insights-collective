// ABOUTME: Public catalog readiness: a stored Published flag alone does not list a course; it also needs a
// ABOUTME: published section that public visitors can read. Read failures hide courses (fail closed).
import { supabase } from '@/integrations/supabase/client';
import { createLogger } from '@/utils/logger';

const logger = createLogger('catalogReadiness');

/**
 * Keep only courses with at least one published section. Public visitors cannot read lesson rows
 * (content_items is enrollment-scoped), so a published section is the strongest readiness signal
 * the browser can verify; full lesson-level readiness needs a database aggregate.
 */
export async function filterCatalogReadyCourses<T extends { id: string }>(courses: T[]): Promise<T[]> {
  if (courses.length === 0) return courses;
  const { data, error } = await supabase
    .from('modules')
    .select('course_id')
    .eq('published', true)
    .in('course_id', courses.map((c) => c.id));
  if (error) {
    logger.warn('Could not verify course availability; hiding unverified courses:', error);
    return [];
  }
  const ready = new Set((data ?? []).map((m: { course_id: string | null }) => m.course_id));
  return courses.filter((c) => ready.has(c.id));
}
