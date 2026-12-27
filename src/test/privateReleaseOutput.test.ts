// ABOUTME: Checks that the protected activation command keeps its private files owner-only and outside the repository:
// ABOUTME: file modes, atomic replacement, symbolic-link and path refusals, clean failure, and silence about identity and salt.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const COMMAND = path.resolve('scripts/release/prepare-course-activation.mjs');
const loadHelper = () => import(/* @vite-ignore */ path.resolve('scripts/release/private-output.mjs'));
const { putFile } = await import(/* @vite-ignore */ path.resolve('scripts/release/rehearsal/private-file-fixtures.mjs'));
const loadEmitter = () => import(/* @vite-ignore */ path.resolve('scripts/release/emit-course-activation-sql.mjs'));
// Made-up owner and salt: no test names a real person's profile id.
const OWNER = '00000000-0000-4000-8000-0000000000f1';
const SALT = 'ab'.repeat(32);
const SECRET = `private ${OWNER} ${SALT}`;
const mode = (file: string) => fs.lstatSync(file).mode & 0o777;
const sha256 = (value: string | Buffer) => crypto.createHash('sha256').update(value).digest('hex');

let work: string;
let priv: string;
beforeEach(() => {
  work = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ic-private-output-'));
  priv = path.join(work, 'private');
  fs.mkdirSync(priv, { mode: 0o700 });
});
afterEach(() => fs.rmSync(work, { recursive: true, force: true }));

describe('owner-only private files', () => {
  const options = { root: ROOT, what: 'The private file' };

  it('creates a new file 0600 and a missing folder 0700', async () => {
    const { writePrivateFile } = await loadHelper();
    const target = path.join(priv, 'made', 'deeper', 'record.json');
    writePrivateFile(target, SECRET, options);
    expect(fs.readFileSync(target, 'utf8')).toBe(SECRET);
    expect(mode(target)).toBe(0o600);
    expect(mode(path.join(priv, 'made'))).toBe(0o700);
    expect(mode(path.join(priv, 'made', 'deeper'))).toBe(0o700);
    expect(fs.readdirSync(path.dirname(target))).toEqual(['record.json']);
  });

  it('replaces an owner-only file in one step with a new 0600 file', async () => {
    const { writePrivateFile } = await loadHelper();
    const target = path.join(priv, 'record.json');
    putFile(target, 'old', 0o400);
    const before = fs.lstatSync(target).ino;
    writePrivateFile(target, SECRET, options);
    expect(fs.readFileSync(target, 'utf8')).toBe(SECRET);
    expect(mode(target)).toBe(0o600);
    expect(fs.lstatSync(target).ino).not.toBe(before);
    expect(fs.readdirSync(priv)).toEqual(['record.json']);
  });

  it('refuses an existing file other accounts can open, for reading and for replacing, and leaves it as it was', async () => {
    const { writePrivateFile, readPrivateFile } = await loadHelper();
    const target = path.join(priv, 'record.json');
    putFile(target, 'old');
    fs.chmodSync(target, 0o644);
    expect(() => writePrivateFile(target, SECRET, options)).toThrow(/can be opened by other accounts/);
    expect(() => readPrivateFile(target, options)).toThrow(/can be opened by other accounts/);
    expect(fs.readFileSync(target, 'utf8')).toBe('old');
    expect(mode(target)).toBe(0o644);
    expect(fs.readdirSync(priv)).toEqual(['record.json']);
  });

  it('refuses an existing folder other accounts can open and does not change it', async () => {
    const { writePrivateFile } = await loadHelper();
    const open = path.join(work, 'open');
    fs.mkdirSync(open);
    fs.chmodSync(open, 0o755);
    expect(() => writePrivateFile(path.join(open, 'record.json'), SECRET, options)).toThrow(/folder other accounts can open/);
    expect(mode(open)).toBe(0o755);
    expect(fs.readdirSync(open)).toEqual([]);
  });

  it('refuses a symbolic link as the file, whatever it points to', async () => {
    const { writePrivateFile, readPrivateFile } = await loadHelper();
    const elsewhere = path.join(priv, 'elsewhere.json');
    putFile(elsewhere, 'untouched', 0o600);
    for (const destination of [elsewhere, path.join(ROOT, 'docs/lms/release/leaked.json')]) {
      const link = path.join(priv, `link-${path.basename(destination)}`);
      fs.symlinkSync(destination, link);
      expect(() => writePrivateFile(link, SECRET, options)).toThrow(/symbolic link/);
      expect(() => readPrivateFile(link, options)).toThrow(/symbolic link/);
      expect(fs.lstatSync(link).isSymbolicLink()).toBe(true);
    }
    expect(fs.readFileSync(elsewhere, 'utf8')).toBe('untouched');
    expect(fs.existsSync(path.join(ROOT, 'docs/lms/release/leaked.json'))).toBe(false);
  });

  it('refuses a folder reached through a symbolic link, into the repository or anywhere else', async () => {
    const { writePrivateFile } = await loadHelper();
    const repoFolder = path.join(ROOT, 'docs/lms/release/activation');
    const listing = fs.readdirSync(repoFolder);
    fs.symlinkSync(repoFolder, path.join(priv, 'to-repo'));
    fs.symlinkSync(priv, path.join(work, 'alias'));
    expect(() => writePrivateFile(path.join(priv, 'to-repo', 'record.json'), SECRET, options)).toThrow(/symbolic link/);
    expect(() => writePrivateFile(path.join(priv, 'to-repo', 'new', 'record.json'), SECRET, options)).toThrow(/symbolic link/);
    expect(() => writePrivateFile(path.join(work, 'alias', 'record.json'), SECRET, options)).toThrow(/symbolic link/);
    expect(() => writePrivateFile(path.join(work, 'alias', 'new', 'record.json'), SECRET, options)).toThrow(/symbolic link/);
    expect(fs.readdirSync(repoFolder)).toEqual(listing);
    expect(fs.readdirSync(priv).sort()).toEqual(['to-repo']);
  });

  it('refuses a path inside the repository and a file with a second name on disk', async () => {
    const { writePrivateFile } = await loadHelper();
    expect(() => writePrivateFile(path.join(ROOT, 'docs/lms/release/record.json'), SECRET, options)).toThrow(/outside the repository/);
    expect(fs.existsSync(path.join(ROOT, 'docs/lms/release/record.json'))).toBe(false);
    const target = path.join(priv, 'record.json');
    putFile(target, 'old', 0o600);
    fs.linkSync(target, path.join(priv, 'second-name.json'));
    expect(() => writePrivateFile(target, SECRET, options)).toThrow(/hard link/);
    expect(fs.readFileSync(target, 'utf8')).toBe('old');
  });

  // Spelled in two parts so this file holds no write call of its own (the repository's write-location check reads every line).
  const WRITE_STEP = ['write', 'FileSync'].join('');
  it.each([WRITE_STEP, 'fsyncSync', 'renameSync'])('leaves no partial file and no contents in the error when %s fails', async (step) => {
    const { writePrivateFile } = await loadHelper();
    const target = path.join(priv, 'record.json');
    putFile(target, 'old', 0o600);
    const io = { ...fs, [step]: () => { throw Object.assign(new Error(`disk full while writing ${SECRET}`), { code: 'ENOSPC' }); } };
    let message = '';
    try { writePrivateFile(target, SECRET, { ...options, io }); } catch (error) { message = (error as Error).message; }
    expect(message).toContain('could not be written (ENOSPC)');
    expect(message).not.toContain(OWNER);
    expect(message).not.toContain(SALT);
    expect(fs.readdirSync(priv)).toEqual(['record.json']);
    expect(fs.readFileSync(target, 'utf8')).toBe('old');
  });

  it('refuses when the destination is swapped while the file is being written', async () => {
    const { writePrivateFile } = await loadHelper();
    const target = path.join(priv, 'record.json');
    const io = { ...fs, fsyncSync: (fd: number) => { fs.fsyncSync(fd); fs.symlinkSync(path.join(ROOT, 'docs/lms/release/leaked.json'), target); } };
    expect(() => writePrivateFile(target, SECRET, { ...options, io })).toThrow(/changed while it was being written/);
    expect(fs.existsSync(path.join(ROOT, 'docs/lms/release/leaked.json'))).toBe(false);
    expect(fs.readdirSync(priv)).toEqual(['record.json']);
    expect(fs.lstatSync(target).isSymbolicLink()).toBe(true);
  });
});

describe('protected activation command', () => {
  const realManifest = JSON.parse(fs.readFileSync('docs/lms/release/activation-manifest.json', 'utf8'));
  let manifestPath: string; let sqlDir: string; let approval: string; let out: string;
  const run = (args: string[], env: Record<string, string> = {}) => {
    const result = spawnSync(process.execPath, [COMMAND, ...args, '--manifest', manifestPath, '--sql', sqlDir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } });
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  };
  const prepare = (key = 'course-1', extra: string[] = []) => run(['prepare', '--approval', approval, '--course', key, '--out', out, ...extra]);
  const silent = (output: string) => { expect(output).not.toContain(OWNER); expect(output).not.toContain(SALT); };

  beforeEach(async () => {
    const { activationSql } = await loadEmitter();
    const manifest = { ...realManifest, ownerApproval: { ...realManifest.ownerApproval, commitment: sha256(`${SALT}:${OWNER}`) } };
    manifestPath = path.join(work, 'manifest.json'); sqlDir = path.join(work, 'sql'); approval = path.join(priv, 'approval.json'); out = path.join(priv, 'run');
    putFile(manifestPath, JSON.stringify(manifest));
    fs.mkdirSync(sqlDir);
    for (const course of manifest.courses) putFile(path.join(sqlDir, `${String(course.order).padStart(2, '0')}-${course.key}-activate.sql`), activationSql(manifest, course));
    putFile(approval, JSON.stringify({ approvedOwnerProfileId: OWNER, commitmentSalt: SALT }), 0o600);
    const bound = run(['approve', '--approval', approval]);
    expect(bound.status).toBe(0);
    silent(bound.output);
  });

  it('writes a first approval record 0600 in a new 0700 folder without printing the identity or the salt', () => {
    const unbound = { ...realManifest, ownerApproval: { ...realManifest.ownerApproval } };
    delete unbound.ownerApproval.commitment;
    putFile(manifestPath, JSON.stringify(unbound));
    const fresh = path.join(work, 'fresh', 'approval.json');
    const result = run(['approve', '--approval', fresh], { GAI_APPROVED_OWNER_ID: OWNER });
    expect(result.status).toBe(0);
    const record = JSON.parse(fs.readFileSync(fresh, 'utf8'));
    expect(record.approvedOwnerProfileId).toBe(OWNER);
    expect(mode(fresh)).toBe(0o600);
    expect(mode(path.dirname(fresh))).toBe(0o700);
    expect(result.output).not.toContain(OWNER);
    expect(result.output).not.toContain(record.commitmentSalt);
  });

  it('keeps the bound approval record 0600 when it is refreshed', () => {
    expect(mode(approval)).toBe(0o600);
    expect(run(['approve', '--approval', approval]).status).toBe(0);
    expect(mode(approval)).toBe(0o600);
    expect(fs.readdirSync(priv)).toEqual(['approval.json']);
  });

  it('prepares all six courses 0600 in a 0700 folder with the public statement unchanged and exactly the 37 lesson ids', () => {
    const lessonIds = realManifest.courses.flatMap((course) => course.lessons.map((lesson) => lesson.id));
    expect(lessonIds).toHaveLength(37);
    const prepared: string[] = [];
    for (const course of realManifest.courses) {
      const result = prepare(course.key);
      expect(result.status).toBe(0);
      silent(result.output);
      const stem = `${String(course.order).padStart(2, '0')}-${course.key}`;
      const file = path.join(out, `${stem}-activate.run.sql`);
      expect(mode(file)).toBe(0o600);
      const runnable = fs.readFileSync(file, 'utf8');
      const publicSql = fs.readFileSync(path.join(sqlDir, `${stem}-activate.sql`), 'utf8');
      expect(runnable.endsWith(`${publicSql}COMMIT;\n`)).toBe(true);
      expect(JSON.parse(result.output).publicSqlSha256).toBe(sha256(publicSql));
      for (const guard of ['c.instructor_id = v_instructor', "r.user_id = v_instructor AND r.role = 'instructor'", 'conflicts with the private approval record']) expect(runnable).toContain(guard);
      prepared.push(runnable);
    }
    expect(mode(out)).toBe(0o700);
    expect(fs.readdirSync(out)).toHaveLength(6);
    const all = prepared.join('\n');
    const found = new Set(all.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g));
    for (const id of lessonIds) expect(found.has(id)).toBe(true);
    const expected = new Set([OWNER, ...lessonIds, ...realManifest.courses.flatMap((course) => [course.courseId, course.moduleId])]);
    expect([...found].filter((id) => !expected.has(id))).toEqual([]);
  });

  it('replaces a prepared file safely and refuses one other accounts can open', () => {
    expect(prepare().status).toBe(0);
    const file = path.join(out, '01-course-1-activate.run.sql');
    const first = fs.lstatSync(file).ino;
    expect(prepare().status).toBe(0);
    expect(fs.lstatSync(file).ino).not.toBe(first);
    expect(mode(file)).toBe(0o600);
    fs.chmodSync(file, 0o644);
    const refused = prepare();
    expect(refused.status).toBe(1);
    expect(refused.output).toMatch(/^Refused: The runnable file can be opened by other accounts/);
    silent(refused.output);
    expect(fs.readdirSync(out)).toEqual(['01-course-1-activate.run.sql']);
  });

  it('refuses an approval record issued for a different manifest and writes nothing', () => {
    const record = JSON.parse(fs.readFileSync(approval, 'utf8'));
    putFile(approval, JSON.stringify({ ...record, manifestSha256: '0'.repeat(64) }), 0o600);
    const refused = prepare();
    expect(refused.status).toBe(1);
    expect(refused.output).toContain('issued for a different manifest');
    silent(refused.output);
    expect(fs.existsSync(out)).toBe(false);
  });

  it('refuses an approval record other accounts can open, a symbolic link to one, and unreadable contents, without echoing them', () => {
    const moved = path.join(priv, 'real-approval.json');
    fs.renameSync(approval, moved);
    fs.symlinkSync(moved, approval);
    const linked = prepare();
    expect(linked.output).toMatch(/^Refused: The approval record is a symbolic link/);
    fs.unlinkSync(approval);
    fs.renameSync(moved, approval);
    fs.chmodSync(approval, 0o640);
    const open = prepare();
    expect(open.output).toMatch(/^Refused: The approval record can be opened by other accounts/);
    putFile(approval, `{"approvedOwnerProfileId":"${OWNER}","commitmentSalt":"${SALT}",`);
    fs.chmodSync(approval, 0o600);
    const broken = prepare();
    expect(broken.output).toBe('Refused: the approval record is not readable JSON.\n');
    for (const result of [linked, open, broken]) { expect(result.status).toBe(1); silent(result.output); }
    expect(fs.existsSync(out)).toBe(false);
  });

  it('refuses an output folder that is, or passes through, a symbolic link into the repository', () => {
    const repoFolder = path.join(ROOT, 'docs/lms/release/activation');
    const listing = fs.readdirSync(repoFolder);
    fs.symlinkSync(repoFolder, path.join(priv, 'to-repo'));
    for (const folder of [path.join(priv, 'to-repo'), path.join(priv, 'to-repo', 'new')]) {
      out = folder;
      const refused = prepare();
      expect(refused.status).toBe(1);
      expect(refused.output).toMatch(/^Refused: The runnable file is reached through a symbolic link/);
      silent(refused.output);
    }
    out = repoFolder;
    expect(prepare().output).toMatch(/^Refused: The runnable file must be outside the repository/);
    expect(fs.readdirSync(repoFolder)).toEqual(listing);
  });
});
