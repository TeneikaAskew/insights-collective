// ABOUTME: Emits an idempotent SQL seed for the AI Game Lab from the reusable course template.
// ABOUTME: Output is submitted through the managed migration tool; this script never writes to the database.

import { AI_GAME_LAB_TEMPLATE } from '../src/data/courseTemplates/aiGameLab';
import { publishCourseWhenReadySql } from '../src/data/courseTemplates/guidedCourseSeed';

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;
const json = (value: unknown) => `${sqlString(JSON.stringify(value))}::jsonb`;

const lines: string[] = [
  '-- AI Game Lab seed generated from src/data/courseTemplates/aiGameLab.ts.',
  '-- Touches only this fixed course/module/five lessons; no schema, grants, policies, or other courses change.',
  '-- Order: parent as a draft, then section and lessons, then the parent is published only when it has an instructor',
  '-- and a published lesson (the database readiness rule refuses a published parent before its children).',
  '-- A rerun refreshes content only; publication flags of rows that already exist are left as stored.',
  `INSERT INTO public.courses (id, title, description, category, level, instructor_id, published, status, enrollment_status, duration, tags, difficulty_level, estimated_hours, settings) VALUES (${sqlString(AI_GAME_LAB_TEMPLATE.id)}::uuid, ${sqlString(AI_GAME_LAB_TEMPLATE.title)}, ${sqlString(AI_GAME_LAB_TEMPLATE.description)}, ${sqlString(AI_GAME_LAB_TEMPLATE.category)}, ${sqlString(AI_GAME_LAB_TEMPLATE.level)}, NULL, false, 'draft', 'open', 45, ARRAY[${AI_GAME_LAB_TEMPLATE.tags.map(sqlString).join(', ')}]::text[], 'beginner', ${AI_GAME_LAB_TEMPLATE.estimatedHours}, ${json({ template: { kind: 'guided-lesson', version: 1, workshopId: AI_GAME_LAB_TEMPLATE.lessons[0].workshopId } })}) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, category = EXCLUDED.category, level = EXCLUDED.level, duration = 45, tags = EXCLUDED.tags, difficulty_level = 'beginner', estimated_hours = EXCLUDED.estimated_hours, settings = EXCLUDED.settings, updated_at = now();`,
  `INSERT INTO public.modules (id, course_id, title, description, week, position, published) VALUES (${sqlString(AI_GAME_LAB_TEMPLATE.moduleId)}::uuid, ${sqlString(AI_GAME_LAB_TEMPLATE.id)}::uuid, ${sqlString(AI_GAME_LAB_TEMPLATE.moduleTitle)}, 'Five guided stages: Imagine, Design, Build, Test, and Showcase.', 1, 0, true) ON CONFLICT (id) DO UPDATE SET course_id = EXCLUDED.course_id, title = EXCLUDED.title, description = EXCLUDED.description, week = 1, position = 0, updated_at = now();`,
];

for (const [position, lesson] of AI_GAME_LAB_TEMPLATE.lessons.entries()) {
  const itemId = `a17e0000-0000-4000-8000-000000000${101 + position}`;
  const content = `<p>${lesson.stage.objective}</p><p>Expected output: ${lesson.stage.expectedOutput}</p>`;
  lines.push(
    `INSERT INTO public.content_items (id, course_id, module_id, type, title, content, position, published, settings, created_by) VALUES (${sqlString(itemId)}::uuid, ${sqlString(AI_GAME_LAB_TEMPLATE.id)}::uuid, ${sqlString(AI_GAME_LAB_TEMPLATE.moduleId)}::uuid, 'page', ${sqlString(lesson.stage.title)}, ${sqlString(content)}, ${position}, true, ${json({ guidedLesson: lesson })}, NULL) ON CONFLICT (id) DO UPDATE SET course_id = EXCLUDED.course_id, module_id = EXCLUDED.module_id, type = 'page', title = EXCLUDED.title, content = EXCLUDED.content, position = EXCLUDED.position, settings = EXCLUDED.settings, updated_at = now();`,
  );
}

lines.push(publishCourseWhenReadySql(AI_GAME_LAB_TEMPLATE.id));

process.stdout.write(`${lines.join('\n\n')}\n`);
