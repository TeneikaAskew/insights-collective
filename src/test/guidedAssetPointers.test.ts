// ABOUTME: Guards which hosted picture pointers the imported courses can load, and that slide 47 resolves only to its redacted copy.
// ABOUTME: Reads source files only; it does not prove anything about copies already hosted outside the repository.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAE_ASSETS } from '@/data/courseTemplates/googleAiEssentialsAssets';

const dir = path.resolve('src/assets/guided-labs/gae');
const pointers = fs.readdirSync(dir).filter((f) => f.endsWith('.asset.json'));
const mapSource = fs.readFileSync('src/data/courseTemplates/googleAiEssentialsAssets.ts', 'utf8');
const ORIGINAL_SLIDE_47 = 'course2_lesson12_slide47_2.jpg.asset.json';
const ORIGINAL_SLIDE_47_ASSET_ID = '4a7dbf97-40cf-4e5b-ba06-83adefa285a0';
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));

function sourceFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' || entry.name === 'test' ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
  });
}

describe('imported course picture pointers', () => {
  it('loads every pointer, and the unredacted slide 47 original pointer is absent and imported by nothing', () => {
    const unused = pointers.filter((f) => !mapSource.includes(`/gae/${f}'`));
    expect(unused).toEqual([]);
    expect(pointers).not.toContain(ORIGINAL_SLIDE_47);
    const importers = sourceFiles('src').filter((file) => fs.readFileSync(file, 'utf8').includes(ORIGINAL_SLIDE_47));
    expect(importers).toEqual([]);
  });

  it('serves the redacted copy for slide 47 and never the original object', () => {
    const redacted = read('slide47-privacy-redacted.png.asset.json');
    const shown = GAE_ASSETS['assets/course2_lesson12_slide47_2.jpg'];
    expect(shown.url).toBe(redacted.url);
    expect(redacted.asset_id).not.toBe(ORIGINAL_SLIDE_47_ASSET_ID);
    Object.values(GAE_ASSETS).forEach((asset) => {
      expect(asset.url).not.toContain(ORIGINAL_SLIDE_47_ASSET_ID);
      expect(asset.url).toBeTruthy();
    });
  });

  it('keeps one distinct hosted picture per mapped slide image', () => {
    const urls = Object.values(GAE_ASSETS).map((a) => a.url);
    expect(urls).toHaveLength(37);
    expect(new Set(urls).size).toBe(37);
  });
});
