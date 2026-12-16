// ABOUTME: Instructor notes are out of the release: no app file mounts the notes panel or calls its service,
// ABOUTME: the lesson editor offers no notes tab, and no notes migration or release step exists.
import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const ARCHIVED = ['src/components/course/builder/InstructorNotesPanel.tsx', 'src/services/instructorNotesService.ts'];
function appFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== '__tests__' && full !== 'src/test') appFiles(full, out); }
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) out.push(full);
  }
  return out;
}

it('no app file imports the notes panel or its service', () => {
  const offenders = appFiles('src')
    .filter((file) => !ARCHIVED.includes(file))
    .filter((file) => /InstructorNotesPanel|instructorNotesService|lesson_instructor_notes/.test(fs.readFileSync(file, 'utf8')));
  expect(offenders).toEqual([]);
});
it('the lesson editor shows no Instructor notes tab or section', () => {
  for (const file of ['src/components/course/builder/teachable/LessonEditView.tsx', 'src/components/course/builder/LessonEditorPane.tsx']) {
    expect(fs.readFileSync(file, 'utf8')).not.toMatch(/instructor.?notes/i);
  }
});
it('no notes migration exists and the release documents require none', () => {
  expect(fs.readdirSync('supabase/migrations').filter((name) => /instructor_notes/.test(name))).toEqual([]);
  expect(fs.existsSync('docs/lms/proposals/lesson-instructor-notes.sql')).toBe(false);
  const runbook = fs.readFileSync('docs/lms/main-project-release-runbook.md', 'utf8');
  expect(runbook).not.toMatch(/import-instructor-notes\.mjs|Dispatch[^\n]*20261216050100|42 (?:rows|notes)/);
  expect(runbook).toContain('Instructor notes are not part of this release');
});
