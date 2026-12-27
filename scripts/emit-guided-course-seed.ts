// ABOUTME: Emits idempotent SQL seeds for the Google AI Essentials pathway from its guided-lesson templates.
// ABOUTME: Usage: bun scripts/emit-guided-course-seed.ts <course4|hbcu|authored>. Never writes to the database.

import { buildGuidedCourseSeedSql, type GuidedCourseTemplate } from '../src/data/courseTemplates/guidedCourseSeed';
import { AUTHORED_COURSE_TEMPLATES } from '../src/data/courseTemplates/googleAiEssentialsCourses';
import { COURSE4_TEMPLATE, HBCU_LAB_TEMPLATE } from '../src/data/courseTemplates/googleAiEssentials';

const targets: Record<string, GuidedCourseTemplate[]> = {
  course4: [COURSE4_TEMPLATE],
  hbcu: [HBCU_LAB_TEMPLATE],
  // Courses 1, 2, 3 and 5 are seeded only from their authored templates, so reruns never swap in outline text.
  authored: Object.values(AUTHORED_COURSE_TEMPLATES),
};

const key = process.argv[2];
if (!key || !targets[key]) {
  process.stderr.write(`Usage: emit-guided-course-seed.ts <${Object.keys(targets).join('|')}>\n`);
  process.exit(1);
}
process.stdout.write(targets[key].map(buildGuidedCourseSeedSql).join('\n'));
