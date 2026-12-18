// ABOUTME: Imports reviewed private teaching notes only into the separately authorized main-project notes store.
// ABOUTME: Preflights every existing lesson and revision; defaults to read-only and never overwrites staff notes.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';
const apply = process.argv.includes('--apply');
const file = process.argv.find((arg) => arg.startsWith('--file='))?.slice(7);
if (!file || !path.resolve(file).startsWith('/mnt/documents/.lovable/private-authoring/')) throw new Error('Use the reviewed private authoring payload, not a repository or public asset file.');
const payload = JSON.parse(fs.readFileSync(file, 'utf8'));
if (payload.source_master_sha256 !== 'ea0175a5b02c04a8fa992c1951bdf7c216a44f1cda5598fff69e3914370536c9') throw new Error('Reviewed source master does not match.');
const rows = payload.notes;
if (!Array.isArray(rows) || rows.length !== 42 || new Set(rows.map((r) => r.lesson_id)).size !== 42) throw new Error('Exactly 42 distinct reviewed lesson notes required.');
const allowed = new Map();
for (const [course, count] of [['c1', 6], ['c2', 7], ['c3', 4], ['c4', 7], ['c5', 7], ['b2', 6]]) {
  for (let i = 1; i <= count; i++) allowed.set(`a1e55000-0000-4000-8000-${`${course}${String(i).padStart(2, '0')}`.padStart(12, '0')}`, `a1e55000-0000-4000-8000-${course.padStart(12, '0')}`);
}
for (let i = 101; i <= 105; i++) allowed.set(`a17e0000-0000-4000-8000-${String(i).padStart(12, '0')}`, 'a17e0000-0000-4000-8000-000000000045');
const envFile = fs.readFileSync('.env', 'utf8');
const env = (key) => process.env[key] || envFile.match(new RegExp(`^${key}=["']?([^"'\\n]+)`, 'm'))?.[1];
const url = env('VITE_SUPABASE_URL'), anon = env('VITE_SUPABASE_PUBLISHABLE_KEY');
if (!url || !anon || !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD) throw new Error('Connected project and designated QA admin sign-in required.');
const auth = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD }) });
if (!auth.ok) throw new Error(`QA admin sign-in failed (${auth.status})`);
const session = await auth.json();
const headers = { apikey: anon, authorization: `Bearer ${session.access_token}`, 'content-type': 'application/json' };
async function rpc(name, args) {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(args) });
  if (!response.ok) throw new Error(`Instructor-notes preflight/save failed (${response.status}). Main-project setup and authorized staff access are required; no fallback storage is used.`);
  return response.json();
}
const fields = ['teaching_notes', 'source_references', 'discussion_prompts', 'demo_steps', 'timing'];
const pending = [];
for (const row of rows) {
  if (allowed.get(row.lesson_id) !== row.course_id) throw new Error('Notes outside exact authorized scope.');
  if (!equal(Object.keys(row.notes).sort(), [...fields].sort()) || fields.some((key) => typeof row.notes[key] !== 'string' || row.notes[key].length > 20000)) throw new Error('Invalid private notes payload.');
  const current = await rpc('read_lesson_instructor_notes', { p_course_id: row.course_id, p_lesson_id: row.lesson_id });
  if (current.course_id !== row.course_id || current.lesson_id !== row.lesson_id) throw new Error(`Notes identity not confirmed: ${row.lesson_id}`);
  if (current.revision === 0) pending.push(row);
  else if (current.revision !== 1 || !fields.every((key) => current[key] === row.notes[key])) throw new Error(`Existing staff notes must not be overwritten: ${row.lesson_id}`);
}
console.log(`Preflight passed for ${rows.length} existing lessons; mode=${apply ? 'apply' : 'dry-run'}`);
console.log(`Pending=${pending.length}; confirmed prior imports=${rows.length - pending.length}`);
if (apply) for (const row of pending) {
  const stored = await rpc('save_lesson_instructor_notes', { p_course_id: row.course_id, p_lesson_id: row.lesson_id, p_expected_revision: 0, p_notes: row.notes });
  const current = await rpc('read_lesson_instructor_notes', { p_course_id: row.course_id, p_lesson_id: row.lesson_id });
  if (stored.course_id !== row.course_id || stored.lesson_id !== row.lesson_id || current.course_id !== row.course_id || current.lesson_id !== row.lesson_id || stored.revision !== 1 || current.revision !== 1 || !fields.every((key) => current[key] === row.notes[key])) throw new Error(`Notes readback not confirmed: ${row.lesson_id}`);
  console.log('Verified private notes', row.lesson_id);
}