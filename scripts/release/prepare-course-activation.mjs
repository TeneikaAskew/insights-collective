#!/usr/bin/env node
// ABOUTME: Protected release command: supplies the approved owner's identity to one public activation file at run time,
// ABOUTME: from the private approval record, and writes the runnable file outside the source tree. Never connects anywhere.
//
// Usage:
//   node scripts/release/prepare-course-activation.mjs approve --approval <private file>
//       Writes or refreshes the private approval record. The owner's profile id is read from GAI_APPROVED_OWNER_ID
//       (first time only; an existing record keeps its identity and salt). Prints the commitment for the manifest;
//       once the manifest carries it, a second run binds the record to that exact manifest file.
//   node scripts/release/prepare-course-activation.mjs prepare --approval <private file> --course <key> --out <private folder>
//       Checks the record against the manifest and writes <NN-key>-activate.run.sql: one transaction that sets the
//       identity for that transaction only and then runs the unchanged public activation statement.
// Options for both: [--manifest <file>] [--sql <dir>]
//
// The approval record and every file this writes hold a person's profile id. They stay in private Files and are
// refused inside the repository, so they can never be committed.
//
// Both are owner-only: the folder must be mode 0700 (created that way when missing, never changed when it exists),
// each file is written 0600 beside its destination and renamed over it, and a symbolic link anywhere on the path,
// a file other accounts can open, or a path that resolves into the repository is refused. No message, on any
// stream, carries the identity, the salt or file contents.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrivateOutputError, readPrivateFile, writePrivateFile } from './private-output.mjs';
import { OWNER_ID_SETTING, OWNER_SALT_SETTING, SALT_PATTERN, activationSql, validateManifest } from './emit-course-activation-sql.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
export const ownerCommitment = (salt, ownerId) => sha256(`${salt}:${ownerId}`);
const stop = (message) => { console.error(`Refused: ${message}`); process.exit(1); };
// Runs one private-file step; any failure becomes a refusal that names the cause and never the contents.
const guarded = (step) => {
  try { return step(); } catch (error) {
    stop(error instanceof PrivateOutputError ? error.message : `a private file step failed (${error.code ?? error.name}).`);
  }
};
const readApproval = () => {
  const text = guarded(() => readPrivateFile(approvalPath, { root: ROOT, what: 'The approval record' }));
  if (text === null) return null;
  try { return JSON.parse(text); } catch { return stop('the approval record is not readable JSON.'); }
};
const writeApproval = (record) => guarded(() => writePrivateFile(approvalPath, JSON.stringify(record, null, 1), { root: ROOT, what: 'The approval record' }));

const [mode, ...args] = process.argv.slice(2);
const value = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
const manifestPath = value('--manifest', path.join(ROOT, 'docs/lms/release/activation-manifest.json'));
const approvalPath = value('--approval');
if (!['approve', 'prepare'].includes(mode) || !approvalPath) stop('usage: approve|prepare --approval <private file> (see the file header).');
const manifestBytes = fs.readFileSync(manifestPath);
const manifest = JSON.parse(manifestBytes.toString('utf8'));

if (mode === 'approve') {
  const existing = readApproval();
  const ownerId = existing?.approvedOwnerProfileId ?? process.env.GAI_APPROVED_OWNER_ID ?? '';
  if (!UUID.test(ownerId)) stop('GAI_APPROVED_OWNER_ID is missing or is not a profile id.');
  const salt = existing?.commitmentSalt ?? crypto.randomBytes(32).toString('hex');
  if (!SALT_PATTERN.test(salt)) stop('the existing approval record has a malformed salt.');
  const commitment = ownerCommitment(salt, ownerId);
  if (manifest.ownerApproval?.commitment && manifest.ownerApproval.commitment !== commitment) {
    stop('the manifest commits to a different approval record; nothing was written.');
  }
  if (!manifest.ownerApproval?.commitment) {
    // The record cannot be bound to a manifest that does not carry its commitment yet.
    writeApproval({ approvedOwnerProfileId: ownerId, commitmentSalt: salt, commitment, manifestSha256: null });
    console.log(JSON.stringify({ commitment, boundToManifest: false }));
  } else {
    validateManifest(manifest);
    writeApproval({ approvedOwnerProfileId: ownerId, commitmentSalt: salt, commitment, manifestVersion: manifest.manifestVersion, manifestSha256: sha256(manifestBytes) });
    console.log(JSON.stringify({ commitment, boundToManifest: true, manifestSha256: sha256(manifestBytes) }));
  }
  process.exit(0);
}

// prepare
const outDir = value('--out'); const key = value('--course');
if (!outDir || !key) stop('--course <key> and --out <private folder> are required.');
validateManifest(manifest);
const approval = readApproval();
if (!approval) stop('the private approval record was not found.');
if (!UUID.test(approval.approvedOwnerProfileId ?? '')) stop('the approval record holds no well-formed owner identity.');
if (!SALT_PATTERN.test(approval.commitmentSalt ?? '')) stop('the approval record holds no well-formed salt.');
if (approval.manifestSha256 !== sha256(manifestBytes)) stop('the approval record was issued for a different manifest; re-approve after review.');
if (ownerCommitment(approval.commitmentSalt, approval.approvedOwnerProfileId) !== manifest.ownerApproval.commitment) {
  stop('the owner identity in the approval record conflicts with the commitment in the manifest.');
}
const course = manifest.courses.find((c) => c.key === key);
if (!course) stop(`no approved course has the key ${key}.`);
const stem = `${String(course.order).padStart(2, '0')}-${course.key}`;
const publicSql = fs.readFileSync(path.join(value('--sql', path.join(ROOT, 'docs/lms/release/activation')), `${stem}-activate.sql`), 'utf8');
if (publicSql !== activationSql(manifest, course)) stop(`${stem}-activate.sql is not what the manifest generates; re-emit and review it first.`);
const q = (text) => `'${text}'`;
const runnable = `-- PRIVATE: holds a person's profile id. Keep in private Files; never commit, attach or paste elsewhere.
-- Prepared for ${stem} from manifest ${sha256(manifestBytes)}. One transaction: the identity is set for this
-- transaction only, then the unchanged public activation statement runs. Any refusal rolls the whole transaction back.
BEGIN;
SELECT set_config(${q(OWNER_ID_SETTING)}, ${q(approval.approvedOwnerProfileId)}, true) IS NOT NULL AS owner_identity_supplied;
SELECT set_config(${q(OWNER_SALT_SETTING)}, ${q(approval.commitmentSalt)}, true) IS NOT NULL AS approval_salt_supplied;
${publicSql}COMMIT;
`;
const target = guarded(() => writePrivateFile(path.join(outDir, `${stem}-activate.run.sql`), runnable, { root: ROOT, what: 'The runnable file' }));
console.log(JSON.stringify({ written: path.basename(target), publicSqlSha256: sha256(publicSql), runnableSha256: sha256(runnable) }));
