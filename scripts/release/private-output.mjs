// ABOUTME: Owner-only file handling for the protected release command: reads and atomically replaces private files
// ABOUTME: (mode 0600, folder 0700) and refuses symbolic links, paths inside the repository and files open to other accounts.
//
// Nothing here prints, and no message carries file contents: every refusal names the path's role only.
// Checks are repeated on the open file handle and again just before the rename, so a path that is swapped between
// the check and the write is refused rather than followed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class PrivateOutputError extends Error {}
const refuse = (message) => { throw new PrivateOutputError(message); };
const { O_RDONLY, O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
const OTHERS = 0o077;

const currentUser = () => {
  if (typeof process.getuid !== 'function' || O_NOFOLLOW === undefined) refuse('owner-only permissions cannot be enforced on this system; run the command where they can.');
  return process.getuid();
};
const lstatOrNull = (io, target) => {
  try { return io.lstatSync(target); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
};
const within = (target, root) => {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
};
const refuseInsideRepository = (io, target, root, what) => {
  if (within(target, root) || within(target, io.realpathSync(root))) refuse(`${what} must be outside the repository.`);
};

// Returns the folder's identity once it is proven to be a real owner-only directory outside the repository.
// A missing folder is created 0700 only when `create` is set; an existing one is checked, never changed.
function privateDirectory(io, directory, { root, what, create }) {
  const uid = currentUser();
  const absolute = path.resolve(directory);
  refuseInsideRepository(io, absolute, root, what);
  const missing = [];
  let existing = absolute;
  let stat = lstatOrNull(io, existing);
  while (!stat) {
    missing.unshift(existing);
    const parent = path.dirname(existing);
    if (parent === existing) refuse(`${what} has no existing parent folder.`);
    existing = parent;
    stat = lstatOrNull(io, existing);
  }
  if (stat.isSymbolicLink() || io.realpathSync(existing) !== existing) refuse(`${what} is reached through a symbolic link; give its real path.`);
  if (!stat.isDirectory()) refuse(`${what} is not inside a folder.`);
  refuseInsideRepository(io, existing, root, what);
  if (missing.length && !create) refuse(`${what} was not found.`);
  for (const folder of missing) io.mkdirSync(folder, { mode: 0o700 });
  const final = io.lstatSync(absolute);
  if (final.isSymbolicLink() || !final.isDirectory() || io.realpathSync(absolute) !== absolute) refuse(`${what} is reached through a symbolic link; give its real path.`);
  if (final.uid !== uid) refuse(`${what} is in a folder owned by another account.`);
  if (final.mode & OTHERS) refuse(`${what} is in a folder other accounts can open; use a folder with mode 0700 (this command does not change folders it did not create).`);
  return { path: absolute, dev: final.dev, ino: final.ino };
}

const sameDirectory = (io, directory) => {
  const now = lstatOrNull(io, directory.path);
  return Boolean(now) && now.isDirectory() && now.dev === directory.dev && now.ino === directory.ino && io.realpathSync(directory.path) === directory.path;
};

const refuseUnsafeFile = (stat, uid, what) => {
  if (stat.isSymbolicLink()) refuse(`${what} is a symbolic link.`);
  if (!stat.isFile()) refuse(`${what} is not a regular file.`);
  if (stat.uid !== uid) refuse(`${what} is owned by another account.`);
  if (stat.nlink !== 1) refuse(`${what} has more than one name on disk (hard link).`);
  if (stat.mode & OTHERS) refuse(`${what} can be opened by other accounts; review it, then set mode 0600.`);
};

// Reads a private file through a no-follow handle, or returns null when it does not exist.
export function readPrivateFile(target, { root, what, io = fs }) {
  const uid = currentUser();
  const absolute = path.resolve(target);
  refuseInsideRepository(io, absolute, root, what);
  if (!lstatOrNull(io, path.dirname(absolute))) return null;
  privateDirectory(io, path.dirname(absolute), { root, what, create: false });
  let fd;
  try {
    try { fd = io.openSync(absolute, O_RDONLY | O_NOFOLLOW); } catch (error) {
      if (error.code === 'ENOENT') return null;
      if (error.code === 'ELOOP' || error.code === 'EMLINK') refuse(`${what} is a symbolic link.`);
      refuse(`${what} could not be opened (${error.code ?? 'error'}).`);
    }
    refuseUnsafeFile(io.fstatSync(fd), uid, what);
    return io.readFileSync(fd, 'utf8');
  } finally {
    if (fd !== undefined) io.closeSync(fd);
  }
}

// Writes `content` to `target` as an owner-only file: a new 0600 file is created exclusively beside the target and
// renamed over it, so readers see the old file or the complete new one, and a failure leaves nothing behind.
export function writePrivateFile(target, content, { root, what, io = fs }) {
  const uid = currentUser();
  const absolute = path.resolve(target);
  const directory = privateDirectory(io, path.dirname(absolute), { root, what, create: true });
  const before = lstatOrNull(io, absolute);
  if (before) refuseUnsafeFile(before, uid, what);
  const temporary = path.join(directory.path, `.${path.basename(absolute)}.${crypto.randomBytes(8).toString('hex')}.tmp`);
  let fd; let leftover = false;
  try {
    fd = io.openSync(temporary, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
    leftover = true;
    io.fchmodSync(fd, 0o600);
    const created = io.fstatSync(fd);
    if (!created.isFile() || created.uid !== uid || created.nlink !== 1 || (created.mode & 0o777) !== 0o600) refuse(`${what} cannot be kept owner-only in this folder.`);
    io.writeFileSync(fd, content);
    io.fsyncSync(fd);
    io.closeSync(fd); fd = undefined;
    const now = lstatOrNull(io, absolute);
    if (!sameDirectory(io, directory) || Boolean(now) !== Boolean(before) || (now && (now.ino !== before.ino || now.dev !== before.dev))) {
      refuse(`${what} or its folder changed while it was being written.`);
    }
    if (now) refuseUnsafeFile(now, uid, what);
    io.renameSync(temporary, absolute);
    leftover = false;
    const written = io.lstatSync(absolute);
    if (!written.isFile() || written.ino !== created.ino || written.dev !== created.dev || (written.mode & 0o777) !== 0o600 || !sameDirectory(io, directory)) {
      try { io.unlinkSync(absolute); } catch { /* nothing to remove */ }
      refuse(`${what} was replaced while it was being written; it was removed.`);
    }
  } catch (error) {
    if (error instanceof PrivateOutputError) throw error;
    refuse(`${what} could not be written (${error.code ?? 'error'}); nothing was left behind.`);
  } finally {
    if (fd !== undefined) { try { io.closeSync(fd); } catch { /* already closed */ } }
    if (leftover) { try { io.unlinkSync(temporary); } catch { /* already gone */ } }
  }
  return absolute;
}
