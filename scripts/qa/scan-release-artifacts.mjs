// ABOUTME: Scans a built release folder for private authoring material: personal chat/console links, key-like strings,
// ABOUTME: author-only file names, the unredacted slide 47 object and (when the private payload is present) staff notes text.
// Usage: node scripts/qa/scan-release-artifacts.mjs <build-dir> [--notes=<private notes json>]
// Exit code 1 on any finding. It reads files only and prints file names and rule names, never the matched private text.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) { console.error('Build folder required.'); process.exit(2); }
const notesArg = process.argv.find((a) => a.startsWith('--notes='))?.slice(8);

const rules = [
  ['personal Gemini chat link', /gemini\.google\.com\/(?:u\/\d+\/)?app\/[0-9a-f]{8,}/],
  ['personal cloud console link', /console\.cloud\.google\.com\/[^\s"']*inv=/],
  ['Google API key shape', /AIza[\w-]{30,}/],
  ['secret key shape', /\bsk-[A-Za-z0-9]{20,}\b/],
  ['author-only file name', /remaining_courses_content|instructor_review\.md|presenter_note_excerpts|instructor-notes-prepared/],
  ['staff notes storage in learner bundle data', /"(?:teaching_notes|discussion_prompts|demo_steps)"\s*:\s*"[^"]{20,}/],
];

// The unredacted slide 47 hosted object and its pointer are removed. Only the sha256 of its asset id is kept here, so a build
// can never reintroduce it and this public file does not name it.
const WITHHELD_ID_DIGESTS = new Set(['6a49d1fb37eb7d6f0e673c2b62860d868e141347eef6cbe5c5480ce6e65dd5e2']);
const holdsWithheldId = (text) => (text.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? []).some((id) => WITHHELD_ID_DIGESTS.has(createHash('sha256').update(id).digest('hex')));
const literals = [];
let notesChecked = 0;
if (notesArg && fs.existsSync(notesArg)) {
  const strings = [];
  const walk = (v) => { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(JSON.parse(fs.readFileSync(notesArg, 'utf8')).notes);
  for (const text of strings) for (const paragraph of text.split(/\n+/)) {
    const p = paragraph.trim();
    if (p.length >= 90) { literals.push(['staff teaching-notes text', p.slice(10, 80)]); notesChecked += 1; }
  }
}

const files = [];
const collect = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const full = path.join(d, e.name);
  if (e.isDirectory()) collect(full); else files.push(full);
});
collect(dir);

const findings = [];
for (const file of files) {
  if (/\.(png|jpe?g|webp|gif|ico|woff2?|ttf|mp4|mp3|pdf|wasm)$/i.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const [name, re] of rules) if (re.test(text)) findings.push([name, file]);
  for (const [name, literal] of literals) if (text.includes(literal)) findings.push([name, file]);
  if (holdsWithheldId(text)) findings.push(['unredacted slide 47 asset_id', file]);
}
const byRule = {};
for (const [name, file] of findings) (byRule[name] ??= new Set()).add(path.relative(dir, file));
console.log(`Scanned ${files.length} files in ${dir}; ${rules.length} patterns, ${literals.length + WITHHELD_ID_DIGESTS.size} exact private strings (${notesChecked} staff-notes passages).`);
for (const [name, set] of Object.entries(byRule)) console.log(`FOUND ${name}: ${[...set].slice(0, 5).join(', ')}${set.size > 5 ? ` (+${set.size - 5})` : ''}`);
if (!findings.length) console.log('No private authoring material found.');
process.exit(findings.length ? 1 : 0);
