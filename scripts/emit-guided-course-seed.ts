// ABOUTME: Emits idempotent SQL seeds for the Google AI Essentials pathway from its guided-lesson templates.
// ABOUTME: Usage: bun scripts/emit-guided-course-seed.ts <course4|hbcu|outlines|authored>. Never writes to the database.

import { buildGuidedCourseSeedSql, type GuidedCourseTemplate } from '../src/data/courseTemplates/guidedCourseSeed';
import { AUTHORED_COURSE_TEMPLATES } from '../src/data/courseTemplates/googleAiEssentialsCourses';
import { COURSE4_TEMPLATE, GOOGLE_AI_ESSENTIALS_PATHWAY, HBCU_LAB_TEMPLATE, SOURCE_DECK } from '../src/data/courseTemplates/googleAiEssentials';

const outlineTemplates: GuidedCourseTemplate[] = GOOGLE_AI_ESSENTIALS_PATHWAY.courses
  .filter((course) => course.status === 'outline')
  .map((course) => ({
    contentVersion: 1, id: course.id, moduleId: course.id, itemIds: [], lessons: [], published: false,
    title: course.title,
    description: `Course ${course.order} of Google AI Essentials (outline, not yet available). Source: ${SOURCE_DECK}, slides ${course.slides[0]}–${course.slides[1]}. Planned topics: ${course.outline.join('; ')}.`,
    category: 'ML/AI', level: 'Beginner', estimatedHours: 0, durationMinutes: 0,
    tags: ['AI', 'Google AI Essentials'], moduleTitle: course.title, moduleDescription: '',
  }));

const targets: Record<string, GuidedCourseTemplate[]> = {
  course4: [COURSE4_TEMPLATE],
  hbcu: [HBCU_LAB_TEMPLATE],
  outlines: outlineTemplates,
  authored: Object.values(AUTHORED_COURSE_TEMPLATES),
};

const key = process.argv[2];
if (!key || !targets[key]) {
  process.stderr.write(`Usage: emit-guided-course-seed.ts <${Object.keys(targets).join('|')}>\n`);
  process.exit(1);
}
process.stdout.write(targets[key].map(buildGuidedCourseSeedSql).join('\n'));
