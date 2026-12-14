// ABOUTME: Shared types and an idempotent SQL seed builder for guided-lesson course templates.
// ABOUTME: Pure function: it returns SQL text for the managed migration path and never touches the database.

import type { GuidedLessonConfig } from '@/components/course/learn/guided/guidedLesson';

export interface GuidedCourseTemplate {
  /** Bump when the template content changes; recorded in courses.settings.template.version. */
  contentVersion: number;
  id: string;
  moduleId: string;
  itemIds: string[];
  title: string;
  description: string;
  category: string;
  level: string;
  estimatedHours: number;
  durationMinutes: number;
  tags: string[];
  moduleTitle: string;
  moduleDescription: string;
  /** Catalog visibility. Templates whose content is still pending import must stay false. */
  published: boolean;
  lessons: GuidedLessonConfig[];
}

const sqlString = (value: string) => `'${value.split("'").join("''")}'`;
const json = (value: unknown) => `${sqlString(JSON.stringify(value))}::jsonb`;

export function templateHasPendingContent(template: GuidedCourseTemplate): boolean {
  return template.lessons.some((lesson) => lesson.stage.contentStatus === 'pending-import');
}

/** Throws when a template is inconsistent or would publish unfinished content. */
export function assertSeedableTemplate(template: GuidedCourseTemplate): void {
  if (template.itemIds.length !== template.lessons.length) {
    throw new Error(`${template.title}: itemIds (${template.itemIds.length}) must match lessons (${template.lessons.length}).`);
  }
  if (new Set(template.itemIds).size !== template.itemIds.length) throw new Error(`${template.title}: duplicate item ids.`);
  if (template.published && templateHasPendingContent(template)) {
    throw new Error(`${template.title}: cannot publish while lesson content is pending import.`);
  }
  const minutes = template.lessons.reduce((sum, lesson) => sum + lesson.stage.durationMinutes, 0);
  if (template.lessons.length > 0 && minutes !== template.durationMinutes) {
    throw new Error(`${template.title}: stage minutes ${minutes} do not equal course duration ${template.durationMinutes}.`);
  }
}

/**
 * Upserts only this template's fixed course, module and lesson rows. Reruns converge;
 * other courses, schema, grants and policies are untouched.
 */
export function buildGuidedCourseSeedSql(template: GuidedCourseTemplate): string {
  assertSeedableTemplate(template);
  const published = template.published ? 'true' : 'false';
  const status = template.published ? 'published' : 'draft';
  const workshopId = template.lessons[0]?.workshopId ?? null;
  const settings = { template: { kind: 'guided-lesson', version: template.contentVersion, workshopId } };
  const lines = [
    `-- Guided course seed: ${template.title} (content v${template.contentVersion}). Published: ${published}.`,
    `INSERT INTO public.courses (id, title, description, category, level, instructor_id, published, status, enrollment_status, duration, tags, difficulty_level, estimated_hours, settings) VALUES (${sqlString(template.id)}::uuid, ${sqlString(template.title)}, ${sqlString(template.description)}, ${sqlString(template.category)}, ${sqlString(template.level)}, NULL, ${published}, '${status}', 'open', ${template.durationMinutes}, ARRAY[${template.tags.map(sqlString).join(', ')}]::text[], 'beginner', ${template.estimatedHours}, ${json(settings)}) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, category = EXCLUDED.category, level = EXCLUDED.level, published = EXCLUDED.published, status = EXCLUDED.status, duration = EXCLUDED.duration, tags = EXCLUDED.tags, estimated_hours = EXCLUDED.estimated_hours, settings = EXCLUDED.settings, updated_at = now();`,
  ];
  if (template.lessons.length === 0) return `${lines.join('\n\n')}\n`;
  lines.push(
    `INSERT INTO public.modules (id, course_id, title, description, week, position, published) VALUES (${sqlString(template.moduleId)}::uuid, ${sqlString(template.id)}::uuid, ${sqlString(template.moduleTitle)}, ${sqlString(template.moduleDescription)}, 1, 0, ${published}) ON CONFLICT (id) DO UPDATE SET course_id = EXCLUDED.course_id, title = EXCLUDED.title, description = EXCLUDED.description, published = EXCLUDED.published, updated_at = now();`,
  );
  template.lessons.forEach((lesson, position) => {
    const content = `<p>${lesson.stage.objective}</p><p>Expected output: ${lesson.stage.expectedOutput}</p>`;
    lines.push(
      `INSERT INTO public.content_items (id, course_id, module_id, type, title, content, position, published, settings, created_by) VALUES (${sqlString(template.itemIds[position])}::uuid, ${sqlString(template.id)}::uuid, ${sqlString(template.moduleId)}::uuid, 'page', ${sqlString(lesson.stage.title)}, ${sqlString(content)}, ${position}, ${published}, ${json({ guidedLesson: lesson })}, NULL) ON CONFLICT (id) DO UPDATE SET module_id = EXCLUDED.module_id, type = 'page', title = EXCLUDED.title, content = EXCLUDED.content, position = EXCLUDED.position, published = EXCLUDED.published, settings = EXCLUDED.settings, updated_at = now();`,
    );
  });
  return `${lines.join('\n\n')}\n`;
}
