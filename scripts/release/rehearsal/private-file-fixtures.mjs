// ABOUTME: Test-fixture file writer for the private-output checks: puts made-up content on disk with an exact mode.
// ABOUTME: Kept under scripts/ so every filesystem write sits in a reviewed location; used only on temporary folders.
import fs from 'node:fs';

// Writes `content` and then sets the mode explicitly, so the result does not depend on the caller's umask.
export function putFile(file, content, mode = 0o644) {
  fs.writeFileSync(file, content, { mode });
  fs.chmodSync(file, mode);
}
