#!/usr/bin/env node
// ABOUTME: Read-only check that a served site (or a build folder) carries the reviewed release's fail-closed course code
// ABOUTME: and none of the private authoring material. It only sends GET requests and never signs in or writes anything.
//
// Usage: node scripts/release/verify-served-frontend.mjs <https origin | build dir> [--compare-dir <build of the approved commit>] [--expect-commit <40-char sha>]
// Exit 0 only when every required marker is present and no forbidden pattern is found (and, with --compare-dir,
// the served entry files are the same as that build's). Runbook step 5 runs it against the published site while
// students are still held; activation (step 6) is refused until its result is recorded.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Learner- and staff-facing strings that exist only in the reviewed release. Each one is the visible end of a
// fail-closed path: without it, the served site would offer enrollment or playback for a course that is not ready.
export const REQUIRED_MARKERS = [
  ['enrollment held for an empty course', 'Curriculum not available yet'],
  ['enrollment attempt refused without published curriculum', 'No published curriculum is available'],
  ['text-only slides shown as text cards', 'No picture on the original slides'],
  ['optional extra media card', 'guided-supplementary-media'],
  ['catalog checks for a playable lesson', 'catalog_ready_course_ids'],
  ['staff notes fail closed without their storage', 'Instructor notes are unavailable until the approved main-project setup is applied'],
];
export const FORBIDDEN = [
  ['personal Gemini chat link', /gemini\.google\.com\/(?:u\/\d+\/)?app\/[0-9a-f]{8,}/],
  ['personal cloud console link', /console\.cloud\.google\.com\/[^\s"']*inv=/],
  ['author-only file name', /remaining_courses_content|instructor_review\.md|presenter_note_excerpts|instructor-notes-prepared/],
  // Matched by the sha256 of its asset id, so this public file does not name the withheld picture.
  ['unredacted slide 47 asset', { test: (text) => (text.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? []).some((id) => sha(id) === '6a49d1fb37eb7d6f0e673c2b62860d868e141347eef6cbe5c5480ce6e65dd5e2') }],
  ['staff note fields stored in learner bundle data', /"(?:teaching_notes|discussion_prompts|demo_steps)"\s*:\s*"[^"]{20,}/],
];
const MAX_FILES = 600;
const sha = (text) => createHash('sha256').update(text).digest('hex');

/** Script paths referenced by a page or chunk, as site-absolute paths. */
export function referencedScripts(text, fromPath) {
  const found = new Set();
  for (const m of text.matchAll(/["'(]\/?(assets\/[\w.@-]+\.js)["')]/g)) found.add(`/${m[1]}`);
  const base = path.posix.dirname(fromPath);
  for (const m of text.matchAll(/["']\.\/([\w.@-]+\.js)["']/g)) found.add(path.posix.join(base, m[1]));
  return [...found];
}

export function judge(texts) {
  const all = texts.join('\n');
  const missing = REQUIRED_MARKERS.filter(([, marker]) => !all.includes(marker)).map(([name]) => name);
  const forbidden = FORBIDDEN.filter(([, re]) => re.test(all)).map(([name]) => name);
  return { missing, forbidden, ok: missing.length === 0 && forbidden.length === 0 };
}

async function collect(read) {
  const index = await read('/index.html');
  const texts = [index];
  const queue = referencedScripts(index, '/index.html');
  const seen = new Set(queue);
  while (queue.length > 0) {
    if (seen.size > MAX_FILES) throw new Error('too many script files to check');
    const file = queue.shift();
    const text = await read(file);
    texts.push(text);
    for (const next of referencedScripts(text, file)) if (!seen.has(next)) { seen.add(next); queue.push(next); }
  }
  return { index, texts, entries: referencedScripts(index, '/index.html').sort(), files: seen.size };
}

const dirReader = (dir) => async (file) => fs.readFileSync(path.join(dir, file), 'utf8');
const originReader = (origin) => async (file) => {
  const response = await fetch(`${origin}${file}`, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
  if (!response.ok) throw new Error(`GET ${file} returned ${response.status}`);
  return response.text();
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [target] = process.argv.slice(2);
  const compareDir = process.argv.includes('--compare-dir') ? process.argv[process.argv.indexOf('--compare-dir') + 1] : null;
  if (!target) { console.error('Origin (https://…) or build folder required.'); process.exit(2); }
  const isOrigin = /^https:\/\/[a-z0-9.-]+$/i.test(target);
  if (!isOrigin && !fs.existsSync(path.join(target, 'index.html'))) { console.error('Not an https origin or a build folder with index.html.'); process.exit(2); }
  try {
    const served = await collect(isOrigin ? originReader(target) : dirReader(target));
    const verdict = judge(served.texts);
    console.log(`Checked ${served.files} script files; index.html sha256 ${sha(served.index)}.`);
    for (const [name] of REQUIRED_MARKERS) console.log(`${verdict.missing.includes(name) ? 'MISSING' : 'present'}  ${name}`);
    for (const name of verdict.forbidden) console.log(`FORBIDDEN  ${name}`);
    let same = true;
    if (compareDir) {
      const built = await collect(dirReader(compareDir));
      same = JSON.stringify(built.entries) === JSON.stringify(served.entries);
      console.log(`${same ? 'same' : 'DIFFERENT'}  entry files compared with ${compareDir}`);
    }
    let commitOk = true;
    const expected = process.argv.includes('--expect-commit') ? process.argv[process.argv.indexOf('--expect-commit') + 1] : null;
    if (expected) {
      let revision = { commit: 'unreadable', dirty: null };
      try { revision = JSON.parse(await (isOrigin ? originReader(target) : dirReader(target))('/revision.json')); } catch { /* reported below */ }
      commitOk = /^[0-9a-f]{40}$/.test(expected) && revision.commit === expected && revision.dirty !== true;
      console.log(`${commitOk ? 'same' : 'DIFFERENT'}  commit ${revision.commit}${revision.dirty ? ' with uncommitted changes' : ''}; expected ${expected}`);
    }
    const ok = verdict.ok && same && commitOk;
    console.log(ok ? 'SERVED RELEASE VERIFIED' : 'NOT THE REVIEWED RELEASE: keep students held.');
    process.exit(ok ? 0 : 1);
  } catch (error) {
    console.error(`Could not check the served site: ${error.message}`);
    process.exit(2);
  }
}
