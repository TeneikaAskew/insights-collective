// ABOUTME: Guards the source tree against staff-only authoring files, because the repository is public.
// ABOUTME: The release-candidate export applies the same list plus content rules before anything leaves the draft.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const imported = path.join(root, 'src/data/courseTemplates/imported');

describe('staff-only authoring files stay out of the source tree', () => {
  it.each([
    'instructor_full_lessons.md',
    'authoritative/instructor_review.md',
    'authoritative/remaining_courses_content.json',
  ])('%s is not in the imported course folder', (file) => {
    expect(fs.existsSync(path.join(imported, file))).toBe(false);
  });

  it('the export refuses these files by name', () => {
    const exporter = fs.readFileSync(path.join(root, 'scripts/release/export-release-candidate.mjs'), 'utf8');
    for (const name of ['instructor_full_lessons', 'instructor_review', 'remaining_courses_content', 'instructor-notes-prepared']) {
      expect(exporter).toContain(name);
    }
  });
});
