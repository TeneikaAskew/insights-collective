// Exact-source admission for the one reviewed fault injector. No block stripping
// or general route.abort exception: changes to these bytes require explicit review
// and repinning. Runtime request identity/accounting and egress checks still run.
import { createHash } from 'node:crypto';

const PINS = Object.freeze({
  "e2e/public-catalog/catalog.spec.ts": "d7e68e14b3f874c40825e54200c0eade08a04b495dec0a87cf9b55b909fac18f",
  "e2e/public-catalog/sidebar-rail.spec.ts": "f46140822215990f8c3ce9bfe5556d20c02c62f508f65bfaddd58e78ee1f5084",
  "e2e/public-catalog/recovery.spec.ts": "a4bc0824bcdbfc592a3482b43b7efbe098f9340bb93cce9ca6d3ee2f83848fa2",
  "e2e/public-catalog/support.ts": "e819f43e64f877affe1fe478fc9a839b115bc13909a3ef5473d77e1e509cb1b5",
  "scripts/public-catalog-fixture/catalog-failure.mjs": "8253a65df6111ea8c9eb4dbf876dc3ff33971fc9f51326da7853c4efb43ca4be"
});
export function catalogSourcePolicy(files) {
  const errors = [];
  if (Object.keys(files).sort().join('\n') !== Object.keys(PINS).sort().join('\n')) errors.push('SOURCE_SET');
  for (const [file, hash] of Object.entries(PINS)) {
    const source = files[file];
    if (typeof source !== 'string') { errors.push(`MISSING:${file}`); continue; }
    if (file.endsWith('.spec.ts') && !/^test\.skip\(!UNDER_OWN_CONFIG, NOT_OWN_CONFIG_REASON\);$/m.test(source)) errors.push(`OWN_CONFIG:${file}`);
    if (createHash('sha256').update(source).digest('hex') !== hash) errors.push(`DRIFT:${file}`);
  }
  return errors;
}
