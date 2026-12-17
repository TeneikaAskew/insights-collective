// ABOUTME: Instructor notes are a required staff-only builder capability: the lesson editor mounts the notes tab, only
// ABOUTME: builder code reaches the notes service, and no learner page, lesson data or seed carries note text or storage.
import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const PANEL = 'src/components/course/builder/InstructorNotesPanel.tsx';
const SERVICE = 'src/services/instructorNotesService.ts';
function appFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== '__tests__' && full !== 'src/test') appFiles(full, out); }
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) out.push(full);
  }
  return out;
}
const read = (file: string) => fs.readFileSync(file, 'utf8');

it('the lesson editor offers the Instructor notes tab beside learner content', () => {
  const view = read('src/components/course/builder/teachable/LessonEditView.tsx');
  expect(view).toContain('<TabsTrigger value="instructor-notes"');
  expect(view).toContain('<InstructorNotesPanel courseId={currentItem.course_id} lessonId={currentItem.id} />');
});
it('only course-builder files mount the notes panel, and only the panel calls the notes service', () => {
  const mounts = appFiles('src').filter((file) => file !== PANEL && /InstructorNotesPanel/.test(read(file)));
  expect(mounts.length).toBeGreaterThan(0);
  expect(mounts.filter((file) => !file.startsWith('src/components/course/builder/'))).toEqual([]);
  const callers = appFiles('src').filter((file) => file !== SERVICE && /instructorNotesService|lesson_instructor_notes/.test(read(file)));
  expect(callers).toEqual([PANEL]);
});
it('notes are read and saved only through the two protected functions, never a table write or device storage', () => {
  const service = read(SERVICE);
  expect(service).toContain("'read_lesson_instructor_notes'");
  expect(service).toContain("'save_lesson_instructor_notes'");
  expect(service).not.toMatch(/\.from\(|localStorage|sessionStorage|indexedDB/);
  expect(read(PANEL)).not.toMatch(/localStorage|sessionStorage|indexedDB|dangerouslySetInnerHTML/);
});
it('no lesson template, seed or learner type carries staff note fields', () => {
  const offenders = appFiles('src')
    .filter((file) => file !== PANEL && file !== SERVICE)
    .filter((file) => /teaching_notes|discussion_prompts|demo_steps|source_references/.test(read(file)));
  expect(offenders).toEqual([]);
});
it('the runbook applies, verifies and imports notes only after the main-project change and permission tests', () => {
  const runbook = read('docs/lms/main-project-release-runbook.md');
  const at = (text: string) => { const i = runbook.indexOf(text); expect(i, text).toBeGreaterThan(-1); return i; };
  expect(at('20261216050100_lesson_instructor_notes.sql')).toBeLessThan(at('## 2. Permission tests and CI'));
  expect(at('## 2. Permission tests and CI')).toBeLessThan(at('## 4. Private notes import'));
  expect(at('## 3. Independent QA')).toBeLessThan(at('## 4. Private notes import'));
  expect(runbook).toContain('scripts/qa/import-instructor-notes.mjs');
});
