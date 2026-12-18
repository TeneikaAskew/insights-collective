// ABOUTME: Guards which hosted picture pointers the imported courses can load, and that slide 47 resolves only to its redacted copy.
// ABOUTME: Reads source files only; it does not prove anything about copies already hosted outside the repository.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAE_ASSETS } from '@/data/courseTemplates/googleAiEssentialsAssets';

const dir = path.resolve('src/assets/guided-labs/gae');
const pointers = fs.readdirSync(dir).filter((f) => f.endsWith('.asset.json'));
const mapSource = fs.readFileSync('src/data/courseTemplates/googleAiEssentialsAssets.ts', 'utf8');
const ORIGINAL_SLIDE_47 = 'course2_lesson12_slide47_2.jpg.asset.json';
// sha256 of the withheld picture's asset id; the id itself is not kept in this public file.
const ORIGINAL_SLIDE_47_ASSET_ID_SHA256 = '6a49d1fb37eb7d6f0e673c2b62860d868e141347eef6cbe5c5480ce6e65dd5e2';
const idDigests = (text: string) => (text.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? []).map((id) => createHash('sha256').update(id).digest('hex'));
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
    expect(idDigests(redacted.asset_id)).not.toContain(ORIGINAL_SLIDE_47_ASSET_ID_SHA256);
    Object.values(GAE_ASSETS).forEach((asset) => {
      expect(idDigests(asset.url)).not.toContain(ORIGINAL_SLIDE_47_ASSET_ID_SHA256);
      expect(asset.url).toBeTruthy();
    });
  });

  it('keeps one distinct hosted picture per mapped slide image', () => {
    const urls = Object.values(GAE_ASSETS).map((a) => a.url);
    expect(urls).toHaveLength(37);
    expect(new Set(urls).size).toBe(37);
  });
});
