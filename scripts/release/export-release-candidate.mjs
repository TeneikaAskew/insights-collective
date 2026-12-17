#!/usr/bin/env node
// ABOUTME: Writes a history-free release-candidate export of the committed tree: one patch against a named base commit,
// ABOUTME: a source archive, a per-file manifest and checksums. Refuses when the tree holds private authoring material.
//
// Usage: node scripts/release/export-release-candidate.mjs --base <40-char commit on main> --out <folder> [--notes <private notes json>]
// Why: the repository is public, and this draft's earlier commits contain staff-only files that were later removed.
// Pushing the draft branch would publish those commits. The export carries the final tree only.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
const base = arg('base'); const out = arg('out'); const notesPath = arg('notes');
if (!/^[0-9a-f]{40}$/.test(base ?? '') || !out) { console.error('--base <40-char sha> and --out <folder> are required.'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30 });
const gitRaw = (...a) => execFileSync('git', a, { maxBuffer: 1 << 30 });
if (git('status', '--porcelain').trim()) { console.error('Uncommitted changes: commit first, the export is of a commit.'); process.exit(2); }
const head = git('rev-parse', 'HEAD').trim(); const tree = git('rev-parse', 'HEAD^{tree}').trim();

// Staff-only material must not be in the tree. Names of files that may never be tracked, and content rules.
const forbiddenPaths = /(^|\/)(instructor_review\.md|remaining_courses_content\.json|instructor_full_lessons\.md|presenter_note_excerpts[^/]*|instructor-notes-prepared[^/]*|course2_lesson12_slide47_2\.jpg\.asset\.json|\.env(\.(?!example$)[^/]+)?)$/;
const contentRules = [
  ['personal Gemini chat link', /gemini\.google\.com\/(?:u\/\d+\/)?app\/[0-9a-f]{8,}/],
  ['personal cloud console link', /console\.cloud\.google\.com\/[^\s"']*inv=/],
  ['Google API key shape', /AIza[\w-]{30,}/],
  ['secret key shape', /\bsk-[A-Za-z0-9]{20,}\b/],
  ['GitHub token shape', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['service-role token', /InNlcnZpY2Vfcm9s[Z]S/],
  ['private key block', /BEGIN [A-Z ]*PRIVATE KEY/],
];
// Learner-facing source files whose own wording some staff notes quote; a note passage anywhere else is a leak.
const learnerSources = /^src\/data\/courseTemplates\/imported\/(authoritative\/(remaining_courses_student\.json|verified_slide_inventory\.csv)|course4_manifest\.json|course4_source_traceability\.csv|hbcu_lab_content\.json)$/;
const passages = [];
if (notesPath && fs.existsSync(notesPath)) {
  const walk = (v) => { if (typeof v === 'string') { for (const p of v.split(/\n+/)) { const t = p.trim(); if (t.length >= 90) passages.push(t.slice(10, 80)); } } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(JSON.parse(fs.readFileSync(notesPath, 'utf8')).notes);
}
const entries = git('ls-tree', '-r', 'HEAD').trim().split('\n').map((l) => { const [meta, file] = l.split('\t'); const [mode, , blob] = meta.split(' '); return { file, mode, blob }; });
const findings = []; let quoted = 0;
for (const e of entries) {
  if (forbiddenPaths.test(e.file)) findings.push(`${e.file}: staff-only or secret file is tracked`);
  const text = gitRaw('cat-file', 'blob', e.blob).toString('latin1');
  for (const [name, rx] of contentRules) if (rx.test(text)) findings.push(`${e.file}: ${name}`);
  const n = passages.filter((p) => text.includes(p)).length;
  if (n && learnerSources.test(e.file)) quoted += n; else if (n) findings.push(`${e.file}: ${n} staff-notes passage(s)`);
}
if (findings.length) { console.error(`Export refused, ${findings.length} finding(s):\n  ${findings.join('\n  ')}`); process.exit(1); }

fs.mkdirSync(out, { recursive: true });
const short = head.slice(0, 12);
const patch = gitRaw('diff', '--binary', '--full-index', '--no-renames', base, 'HEAD');
const files = { patch: `release-candidate-${short}.patch`, archive: `release-candidate-${short}-source.tar.gz`, manifest: `release-candidate-${short}-manifest.json` };
fs.writeFileSync(path.join(out, files.patch), patch);
execFileSync('git', ['archive', '--format=tar.gz', '-o', path.join(out, files.archive), 'HEAD']);
const changed = git('diff', '--name-status', '--no-renames', base, 'HEAD').trim().split('\n').map((l) => { const [status, file] = l.split('\t'); return { status, file }; });
const byFile = Object.fromEntries(entries.map((e) => [e.file, e]));
fs.writeFileSync(path.join(out, files.manifest), JSON.stringify({
  base, sourceCommit: head, tree, trackedFiles: entries.length,
  privacy: { rulesChecked: contentRules.length, staffNotePassagesChecked: passages.length, passagesFoundOnlyAsLearnerWording: quoted, findings: 0 },
  changed: changed.map((c) => ({ ...c, mode: byFile[c.file]?.mode ?? null, blob: byFile[c.file]?.blob ?? null })),
}, null, 1));
const sums = Object.values(files).map((f) => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(out, f))).digest('hex')}  ${f}`).join('\n') + '\n';
fs.writeFileSync(path.join(out, `release-candidate-${short}-SHA256SUMS.txt`), sums);
console.log(JSON.stringify({ base, sourceCommit: head, tree, trackedFiles: entries.length, changedFiles: changed.length, staffNotePassagesChecked: passages.length, out }, null, 1));
