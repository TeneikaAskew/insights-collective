// ABOUTME: Vite plugin that publishes which commit a preview or build was made from at /revision.json,
// ABOUTME: so QA can prove it tested the exact reviewed commit. It exposes a commit id and nothing else.
import { execFileSync } from 'node:child_process';

function git(args, cwd) {
  try { return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}

/** The commit the files in `cwd` come from; `dirty` is true when tracked files differ from it. */
export function readRevision(cwd = process.cwd(), env = process.env) {
  const fromGit = git(['rev-parse', 'HEAD'], cwd);
  const fromEnv = [env.RELEASE_COMMIT_SHA, env.GITHUB_SHA, env.COMMIT_SHA].find((v) => /^[0-9a-f]{40}$/.test(v ?? ''));
  const commit = fromGit && /^[0-9a-f]{40}$/.test(fromGit) ? fromGit : fromEnv ?? 'unknown';
  const status = fromGit ? git(['status', '--porcelain', '--untracked-files=no'], cwd) : null;
  return { commit, dirty: status === null ? null : status.length > 0 };
}

export function revisionPlugin() {
  return {
    name: 'release-revision',
    // Preview: answered per request, so it follows new commits without a restart.
    configureServer(server) {
      server.middlewares.use('/revision.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify({ ...readRevision(server.config.root), served: 'preview' }));
      });
    },
    // Build: written once into the output.
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'revision.json', source: JSON.stringify({ ...readRevision(), served: 'build' }) });
    },
  };
}
