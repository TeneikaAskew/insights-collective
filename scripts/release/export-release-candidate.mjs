#!/usr/bin/env node
// ABOUTME: Writes a history-free release-candidate export of the committed tree: one patch against a named base commit,
// ABOUTME: a source archive, a per-file manifest and checksums. Refuses when the tree holds private authoring material.
//
// Usage: node scripts/release/export-release-candidate.mjs --base <40-char commit on main> --out <folder> --identities <private identities json> [--notes <private notes json>]
// Why: the repository is public, and this draft's earlier commits contain staff-only files that were later removed.
// Pushing the draft branch would publish those commits. The export carries the final tree only.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
const base = arg('base'); const out = arg('out'); const notesPath = arg('notes'); const identitiesPath = arg('identities');
if (!/^[0-9a-f]{40}$/.test(base ?? '') || !out) { console.error('--base <40-char sha> and --out <folder> are required.'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30 });
const gitRaw = (...a) => execFileSync('git', a, { maxBuffer: 1 << 30 });
if (git('status', '--porcelain').trim()) { console.error('Uncommitted changes: commit first, the export is of a commit.'); process.exit(2); }
const head = git('rev-parse', 'HEAD').trim(); const tree = git('rev-parse', 'HEAD^{tree}').trim();

// Staff-only material must not be in the tree. Names of files that may never be tracked, and content rules.
const forbiddenPaths = /(^|\/)(instructor_review\.md|remaining_courses_content\.json|instructor_full_lessons\.md|presenter_note_excerpts[^/]*|instructor-notes-prepared[^/]*|round4-fixture-cleanup\.mjs|cmp\.mjs|fix\.mjs|sync-lesson-narrative\.ts|course2_lesson12_slide47_2\.jpg\.asset\.json|\.env(\.(?!example$)[^/]+)?)$/;
const contentRules = [
  ['personal Gemini chat link', /gemini\.google\.com\/(?:u\/\d+\/)?app\/[0-9a-f]{8,}/],
  ['personal cloud console link', /console\.cloud\.google\.com\/[^\s"']*inv=/],
  ['Google API key shape', /AIza[\w-]{30,}/],
  ['secret key shape', /\bsk-[A-Za-z0-9]{20,}\b/],
  ['GitHub token shape', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['service-role token', /InNlcnZpY2Vfcm9s[Z]S/],
  ['private key block', /BEGIN [A-Z ]*PRIVATE KEY/],
];
// Rules for the lines this export adds to the base commit: operational detail of the hosted project and its QA fixtures.
// They apply to added lines only, because main already carries its own e2e configuration.
const demoToken = (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).iss === 'supabase-demo'; } catch { return false; } };
const exclusions = JSON.parse(fs.readFileSync('docs/lms/release/public-export-exclusions.json', 'utf8'));
const withheldIds = new Set(exclusions.withheldRecordIdDigests);
// Private list of the people whose link to a course must not be added: profile ids, id fragments and names. It is
// read from private Files and never written anywhere; without it the export cannot claim the check and refuses.
const personTerms = identitiesPath && fs.existsSync(identitiesPath) ? (JSON.parse(fs.readFileSync(identitiesPath, 'utf8')).terms ?? []).map((t) => String(t).toLowerCase()).filter((t) => t.length >= 4) : [];
if (personTerms.length === 0) { console.error('--identities <private identities json> with at least one term is required: the person-to-course check cannot be skipped.'); process.exit(2); }
const addedLineRules = [
  ['project token literal', (l) => (l.match(/eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g) ?? []).some((t) => !demoToken(t))],
  ['QA account address', (l) => /\be2e-[\w.-]+@insightscollective\.org/.test(l)],
  ['hosted project address', (l) => /\b[a-z0-9]{20}\.supabase\.co\b/.test(l)],
  ['draft preview address', (l) => /id-preview[\w-]*--[0-9a-f-]{36}\.lovable\.app/.test(l)],
  ['draft branch or draft id', (l) => /\b(?:thr|drft)_[0-9a-z]{10,}\b/.test(l)],
  ['signed link', (l) => /\/object\/sign\/|X-Amz-Signatur[e]=|[?&]token=eyJ/.test(l)],
  ['private person identity (profile id, id fragment or name)', (l) => { const lower = l.toLowerCase(); return personTerms.some((t) => lower.includes(t)); }],
  ['hard-coded owner identity', (l) => /"(?:approvedInstructorId|approvedOwnerProfileId|commitmentSalt)"\s*:\s*"[0-9a-f]|v_instructor (?:constant )?uuid :=\s*'|set_config\('gai_release\.[a-z_]+', '[0-9a-f]{8}/.test(l)],
  ['withheld record id', (l) => (l.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? []).some((id) => withheldIds.has(crypto.createHash('sha256').update(id).digest('hex')))],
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
let addedFile = ''; let addedLines = 0;
for (const line of gitRaw('diff', '-U0', '--no-renames', '--text', base, 'HEAD').toString('latin1').split('\n')) {
  if (line.startsWith('+++ ')) { addedFile = line.slice(6); continue; }
  if (!line.startsWith('+')) continue;
  addedLines += 1;
  for (const [name, hit] of addedLineRules) if (hit(line)) findings.push(`${addedFile}: ${name} in an added line`);
}
for (const e of exclusions.removedFromSource) if (entries.some((x) => x.file === e.path)) findings.push(`${e.path}: withheld file is tracked`);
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
  privacy: { rulesChecked: contentRules.length, addedLineRulesChecked: addedLineRules.length, privatePersonTermsChecked: personTerms.length, addedLinesChecked: addedLines, staffNotePassagesChecked: passages.length, passagesFoundOnlyAsLearnerWording: quoted, findings: 0 },
  withheld: { privateArchive: exclusions.privateArchive, ownerIdentity: exclusions.ownerIdentity, removedFromSource: exclusions.removedFromSource, reworded: exclusions.reworded, retainedOnPurpose: exclusions.retainedOnPurpose },
  changed: changed.map((c) => ({ ...c, mode: byFile[c.file]?.mode ?? null, blob: byFile[c.file]?.blob ?? null })),
}, null, 1));
const sums = Object.values(files).map((f) => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(out, f))).digest('hex')}  ${f}`).join('\n') + '\n';
fs.writeFileSync(path.join(out, `release-candidate-${short}-SHA256SUMS.txt`), sums);
console.log(JSON.stringify({ base, sourceCommit: head, tree, trackedFiles: entries.length, changedFiles: changed.length, staffNotePassagesChecked: passages.length, privatePersonTermsChecked: personTerms.length, addedLineRulesChecked: addedLineRules.length, addedLinesChecked: addedLines, out }, null, 1));
