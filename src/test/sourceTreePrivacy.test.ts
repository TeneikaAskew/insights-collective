// ABOUTME: Guards the source tree against staff-only authoring files, because the repository is public.
// ABOUTME: The release-candidate export applies the same list plus content rules before anything leaves the draft.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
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

  it('one-off hosted-project utilities are withheld from the tree and the export refuses them', () => {
    const exclusions = JSON.parse(fs.readFileSync(path.join(root, 'docs/lms/release/public-export-exclusions.json'), 'utf8'));
    const withheld = exclusions.removedFromSource.map((e: { path: string }) => e.path);
    expect(withheld).toEqual(expect.arrayContaining(['scripts/qa/round4-fixture-cleanup.mjs', 'scripts/qa/cmp.mjs', 'scripts/qa/fix.mjs']));
    for (const file of withheld) expect(fs.existsSync(path.join(root, file)), file).toBe(false);
    const exporter = fs.readFileSync(path.join(root, 'scripts/release/export-release-candidate.mjs'), 'utf8');
    expect(exporter).toContain('removedFromSource');
  });

  it('release tools and QA docs name no QA account and no private fixture record', () => {
    const exclusions = JSON.parse(fs.readFileSync(path.join(root, 'docs/lms/release/public-export-exclusions.json'), 'utf8'));
    const digests = new Set<string>(exclusions.withheldRecordIdDigests);
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
    for (const file of [...walk(path.join(root, 'docs/lms')), ...walk(path.join(root, 'scripts/qa')), ...walk(path.join(root, 'scripts/release'))]) {
      const text = fs.readFileSync(file, 'utf8');
      expect(/\be2e-[\w.-]+@insightscollective\.org/.test(text), file).toBe(false);
      const ids = text.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? [];
      expect(ids.filter((id) => digests.has(createHash('sha256').update(id).digest('hex'))), file).toEqual([]);
    }
  });
});
