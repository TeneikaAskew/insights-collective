// ABOUTME: Synchronizes only approved narrative changes on exact existing lesson IDs through the QA admin session.
// ABOUTME: Uses settings and timestamp compare-and-swap plus persisted readback; never touches progress or publication.
import fs from 'node:fs';
import { isDeepStrictEqual as equal } from 'node:util';
import { AUTHORED_COURSE_TEMPLATES } from '../../src/data/courseTemplates/googleAiEssentialsCourses';
import { COURSE4_TEMPLATE, HBCU_LAB_TEMPLATE } from '../../src/data/courseTemplates/googleAiEssentials';

const apply = process.argv.includes('--apply');
const envFile = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const env = (key: string) => process.env[key] || envFile.match(new RegExp(`^${key}=["']?([^"'\\n]+)`, 'm'))?.[1];
const url = env('VITE_SUPABASE_URL');
const anon = env('VITE_SUPABASE_PUBLISHABLE_KEY');
if (!url || !anon || !process.env.E2E_ADMIN_PASSWORD) throw new Error('Designated QA admin credentials and connected project configuration are required.');
const auth = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'e2e-admin@insightscollective.org', password: process.env.E2E_ADMIN_PASSWORD }) });
if (!auth.ok) throw new Error(`QA admin sign-in failed (${auth.status})`);
const session = await auth.json();
const headers = { apikey: anon, authorization: `Bearer ${session.access_token}`, 'content-type': 'application/json', prefer: 'return=representation' };
async function read(path: string) {
  const response = await fetch(`${url}/rest/v1/${path}`, { headers });
  if (!response.ok) throw new Error(`Read failed (${response.status})`);
  return response.json();
}
const roles = await read(`user_roles?user_id=eq.${session.user.id}&select=role`);
if (!roles.some((r: any) => r.role === 'admin')) throw new Error('Actual admin role required.');
const approvedStages = new Set(['gae-c1-l02', 'gae-c1-l04', 'gae-c1-l05', 'gae-c1-l06', 'gae-c2-l01', 'gae-c2-l03', 'gae-c2-l04', 'gae-c2-l05', 'gae-c2-l06', 'gae-c2-l07', 'gae-c3-l01', 'gae-c3-l04', 'gae-c5-l01', 'gae-c5-l02', 'gae-c5-l03', 'gae-c5-l05', 'gae-c1-l03', 'gae-c2-l02', 'gae-c3-l02', 'gae-c3-l03', 'gae-c5-l04']);
// Lessons whose source slides are text only: their slide words are shown as native text cards.
const textOnlyStages = new Set(['gae-c1-l03', 'gae-c2-l02', 'gae-c3-l04', 'gae-c5-l01']);
// Lessons with an owner-approved optional extra video.
const supplementaryStages = new Set(['gae-c1-l05']);
const templates = [...Object.values(AUTHORED_COURSE_TEMPLATES), COURSE4_TEMPLATE, HBCU_LAB_TEMPLATE];
const plans: { row: any; settings: any; courseId: string; stageId: string }[] = [];
const before: any[] = [];
for (const template of templates) {
  const course = await read(`courses?id=eq.${template.id}&select=id,title,published,status,instructor_id`);
  const modules = await read(`modules?course_id=eq.${template.id}&select=id,published&order=id`);
  const enrollments = await read(`enrollments?course_id=eq.${template.id}&select=id&order=id`);
  before.push({ course, modules, enrollments });
  const rows = await read(`content_items?course_id=eq.${template.id}&select=id,course_id,module_id,title,position,published,settings,updated_at&order=position`);
  if (course.length !== 1 || course[0].title !== template.title || rows.length !== template.lessons.length) throw new Error(`Unexpected existing course data: ${template.id}`);
  for (const [index, authoredLesson] of template.lessons.entries()) {
    // JSON storage omits undefined optional properties; compare the actual persisted representation.
    const guidedLesson = JSON.parse(JSON.stringify(authoredLesson));
    const row = rows.find((r: any) => r.id === template.itemIds[index]);
    if (!row || row.module_id !== template.moduleId || row.position !== index || row.title !== guidedLesson.stage.title || row.published !== false) throw new Error(`Unexpected existing lesson: ${template.itemIds[index]}`);
    if (equal(row.settings.guidedLesson, guidedLesson)) continue;
    if (!approvedStages.has(guidedLesson.stage.id)) throw new Error(`Unapproved mismatch: ${row.id}`);
    const permitted = structuredClone(row.settings.guidedLesson);
    permitted.stage.instructions = guidedLesson.stage.instructions;
    if (guidedLesson.stage.citations) permitted.stage.citations = guidedLesson.stage.citations;
    if (textOnlyStages.has(guidedLesson.stage.id) && permitted.stage.illustration.assetStatus === 'text-only-source' && !permitted.stage.illustration.imageUrl) permitted.stage.illustration = guidedLesson.stage.illustration;
    if (supplementaryStages.has(guidedLesson.stage.id) && guidedLesson.stage.supplementaryMedia) permitted.stage.supplementaryMedia = guidedLesson.stage.supplementaryMedia;
    if (!equal(permitted, guidedLesson)) throw new Error(`Mismatch outside approved instructions/citations/slide text/extra media: ${row.id}`);
    plans.push({ row, courseId: template.id, stageId: guidedLesson.stage.id, settings: { ...row.settings, guidedLesson } });
  }
}
console.log(`${apply ? 'Applying' : 'Dry run'}: ${plans.length} exact approved lesson changes`);
for (const plan of plans) {
  if (!apply) { console.log('Proposed', plan.row.id, plan.stageId); continue; }
  const params = new URLSearchParams({ id: `eq.${plan.row.id}`, course_id: `eq.${plan.courseId}`, updated_at: `eq.${plan.row.updated_at}`, settings: `eq.${JSON.stringify(plan.row.settings)}`, select: 'id,published,settings,updated_at' });
  const response = await fetch(`${url}/rest/v1/content_items?${params}`, { method: 'PATCH', headers, body: JSON.stringify({ settings: plan.settings }) });
  if (!response.ok) throw new Error(`Guarded update failed for ${plan.row.id} (${response.status})`);
  const stored = await response.json();
  if (stored.length !== 1 || !equal(stored[0].settings, plan.settings) || stored[0].published !== false) throw new Error(`Guarded save not confirmed: ${plan.row.id}`);
  const [readback] = await read(`content_items?id=eq.${plan.row.id}&select=id,published,settings`);
  if (!readback || !equal(readback.settings, plan.settings) || readback.published !== false) throw new Error(`Persisted readback failed: ${plan.row.id}`);
  console.log('Verified saved', plan.row.id, plan.stageId);
}
for (const [index, template] of templates.entries()) {
  const after = { course: await read(`courses?id=eq.${template.id}&select=id,title,published,status,instructor_id`), modules: await read(`modules?course_id=eq.${template.id}&select=id,published&order=id`), enrollments: await read(`enrollments?course_id=eq.${template.id}&select=id&order=id`) };
  if (!equal(before[index], after)) throw new Error(`Course/module/enrollment identity changed: ${template.id}`);
}
console.log('Parent/module flags, canonical instructor values and enrollment IDs unchanged. No progress writes made.');