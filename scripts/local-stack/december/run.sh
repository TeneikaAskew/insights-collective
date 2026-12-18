#!/usr/bin/env bash
# ABOUTME: Apply the exact December LMS SQL on a disposable, loopback-only stack and record evidence.
# ABOUTME: Never calls Supabase remote endpoints or changes hosted course, note, or learner data.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ROOT"
[ -n "${SUPABASE_DB_URL:-}" ] || { echo "December stack DB URL missing" >&2; exit 2; }
node scripts/local-db/assert-local-dsn.mjs "$SUPABASE_DB_URL" >/dev/null
node scripts/e2e/assert-safe-target.mjs --mutating >/dev/null
node scripts/ci/check-local-target.mjs env >/dev/null

OUT="${RUNNER_TEMP:-$PWD}/december-evidence"
mkdir -p "$OUT"
MIGRATIONS=(
  "supabase/migrations/20261216050000_course_readiness_enforcement.sql"
  "supabase/migrations/20261216050100_lesson_instructor_notes.sql"
)
: > "$OUT/migration-sha256.txt"
for f in "${MIGRATIONS[@]}"; do
  [ -s "$f" ] || { echo "missing migration $f" >&2; exit 2; }
  sha256sum "$f" >> "$OUT/migration-sha256.txt"
  echo "Applying disposable-stack migration: ${f##*/}"
  env -u PGHOST -u PGHOSTADDR -u PGSERVICE -u PGSERVICEFILE -u PGPORT -u PGPASSFILE \
    psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -q -f "$f"
done

env -u PGHOST -u PGHOSTADDR -u PGSERVICE -u PGSERVICEFILE -u PGPORT -u PGPASSFILE \
  psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -f scripts/local-stack/december/verify.sql \
  > "$OUT/schema-and-role-witnesses.txt"
cat "$OUT/migration-sha256.txt"
tail -12 "$OUT/schema-and-role-witnesses.txt"
echo "December disposable-stack migrations and role witnesses: PASS"
