#!/usr/bin/env node
// ABOUTME: Emits one activation and one rollback SQL file per approved course from the exact-ID activation manifest.
// ABOUTME: Pure text generation: it never connects to a database. `--check` fails when a committed file differs.
//
// Usage: node scripts/release/emit-course-activation-sql.mjs [--manifest <file>] [--out <dir>] [--check]
//
// The files it writes name no person. The approved owner's profile id is supplied when an activation is run
// (scripts/release/prepare-course-activation.mjs, from the private approval record) and each file checks it against
// the salted commitment in the manifest, so a missing, malformed or different identity is refused.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// The existing Game Lab is out of scope for this release and must never appear in an activation file.
export const EXCLUDED_ID_PREFIX = 'a17e0000-';
export const ACTIVATION_ACTION = 'gai_course_activation';
export const ROLLBACK_ACTION = 'gai_course_activation_rollback';
// Transaction-local settings the protected release command sets before the activation statement.
export const OWNER_ID_SETTING = 'gai_release.approved_owner_id';
export const OWNER_SALT_SETTING = 'gai_release.owner_approval_salt';
export const UUID_SQL_PATTERN = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
export const SALT_PATTERN = /^[0-9a-f]{64}$/;
// Keys that would put a person's identity into the public manifest.
const IDENTITY_KEYS = /instructorid|ownerid|profileid|userid|salt/i;

const q = (value) => `'${String(value).split("'").join("''")}'`;

/** Throws unless the manifest is a complete, in-scope, duplicate-free allowlist. */
export function validateManifest(manifest) {
  if (!Number.isInteger(manifest.manifestVersion)) throw new Error('manifestVersion must be an integer');
  const identityKey = Object.keys(manifest).concat(Object.keys(manifest.ownerApproval ?? {})).find((key) => IDENTITY_KEYS.test(key));
  if (identityKey) throw new Error(`${identityKey} must not be in the manifest: the owner identity is supplied at run time from the private approval record`);
  if (!SALT_PATTERN.test(manifest.ownerApproval?.commitment ?? '')) throw new Error('ownerApproval.commitment must be the 64-character commitment from the private approval record');
  const seen = new Set();
  const claim = (id, what) => {
    if (!UUID.test(id ?? '')) throw new Error(`${what} is not a uuid`);
    if (id.startsWith(EXCLUDED_ID_PREFIX)) throw new Error(`${what} belongs to the Game Lab, which is out of scope`);
    if (seen.has(id)) throw new Error(`${what} is listed twice`);
    seen.add(id);
  };
  if (!Array.isArray(manifest.courses) || manifest.courses.length === 0) throw new Error('courses must be a non-empty list');
  manifest.courses.forEach((course) => {
    if (!/^[a-z0-9-]+$/.test(course.key ?? '')) throw new Error('course key must be lowercase letters, digits and dashes');
    claim(course.courseId, `${course.key} courseId`);
    claim(course.moduleId, `${course.key} moduleId`);
    if (!course.title || !course.moduleTitle) throw new Error(`${course.key} needs its stored course and section titles`);
    if (!Array.isArray(course.lessons) || course.lessons.length === 0) throw new Error(`${course.key} has no lessons`);
    course.lessons.forEach((lesson, index) => {
      claim(lesson.id, `${course.key} lesson ${index}`);
      if (lesson.position !== index) throw new Error(`${course.key} lesson ${index} is out of order`);
      if (!lesson.title) throw new Error(`${course.key} lesson ${index} has no title`);
      if (!/^[0-9a-f]{32}$/.test(lesson.settingsMd5 ?? '')) throw new Error(`${course.key} lesson ${index} has no content checksum`);
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(lesson.updatedAt ?? '')) throw new Error(`${course.key} lesson ${index} has no stored timestamp`);
    });
  });
  const orders = manifest.courses.map((c) => c.order).sort((a, b) => a - b);
  if (orders.some((order, index) => order !== index + 1)) throw new Error('course order must be 1..n without gaps');
  return manifest;
}

const expectedJson = (course) => JSON.stringify(course.lessons.map((l) => ({
  id: l.id, position: l.position, title: l.title, settings_md5: l.settingsMd5, updated_at: l.updatedAt,
})));

export function activationSql(manifest, course) {
  const n = course.lessons.length;
  return `-- ABOUTME: Exact-ID activation of "${course.title}": its one section and ${n} approved lessons, in one atomic statement.
-- ABOUTME: Generated from docs/lms/release/activation-manifest.json (version ${manifest.manifestVersion}); edit the manifest, not this file.
--
-- Run only from the main project, only at runbook step 6, after steps 1-5 passed. This file is a single DO
-- statement: it either changes exactly ${n + 1} publication flags and writes one audit snapshot, or changes nothing.
-- It never touches the course parent, enrollments, progress, grants, policies or any other course.
-- Fill in the two values below first; the placeholders are refused.
-- This file names no person. Run it only as prepared by scripts/release/prepare-course-activation.mjs, which sets the
-- approved owner's profile id and the approval salt for this transaction from the private approval record. Without
-- them, or with an identity that does not match the commitment below, the statement stops before any lock or write.
DO $activation$
DECLARE
  v_served_release text := 'REPLACE_WITH_VERIFIED_SERVED_COMMIT';   -- 40-character commit the published site was verified to serve (step 5)
  v_independent_qa text := 'REPLACE_WITH_QA_SIGNOFF_REFERENCE';     -- where the independent QA sign-off for that commit is recorded (step 4)
  v_course constant uuid := ${q(course.courseId)};
  v_module constant uuid := ${q(course.moduleId)};
  v_owner_supplied constant text := current_setting('${OWNER_ID_SETTING}', true);
  v_owner_salt constant text := current_setting('${OWNER_SALT_SETTING}', true);
  v_owner_commitment constant text := ${q(manifest.ownerApproval.commitment)};
  v_instructor uuid;
  v_expected constant jsonb := ${q(expectedJson(course))}::jsonb;
  v_ids uuid[];
  v_bad uuid[];
  v_pre_lessons jsonb; v_post_lessons jsonb; v_pre_module jsonb; v_post_module jsonb;
  v_activation constant uuid := gen_random_uuid();
  v_ready boolean;
  n integer;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);
  PERFORM set_config('lock_timeout', '5s', true);

  IF v_served_release !~ '^[0-9a-f]{40}$' THEN
    RAISE EXCEPTION 'Set v_served_release to the full commit the published site was verified to serve.';
  END IF;
  IF v_independent_qa ~ '^REPLACE_' OR length(btrim(v_independent_qa)) < 8 THEN
    RAISE EXCEPTION 'Set v_independent_qa to the recorded independent QA sign-off for that commit.';
  END IF;

  -- Approved owner identity: supplied for this run only, and it must be the one the private approval record commits to.
  IF v_owner_supplied IS NULL OR v_owner_supplied !~ '${UUID_SQL_PATTERN}' THEN
    RAISE EXCEPTION 'Approved owner identity was not supplied or is malformed; run this file as prepared by the protected release command.';
  END IF;
  IF v_owner_salt IS NULL OR v_owner_salt !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Owner approval salt was not supplied or is malformed; run this file as prepared by the protected release command.';
  END IF;
  IF encode(sha256(convert_to(v_owner_salt || ':' || v_owner_supplied, 'UTF8')), 'hex') <> v_owner_commitment THEN
    RAISE EXCEPTION 'Supplied owner identity conflicts with the private approval record; nothing was changed.';
  END IF;
  v_instructor := v_owner_supplied::uuid;

  -- Database readiness enforcement (runbook step 1) must already be live.
  IF to_regprocedure('public.course_has_deliverable_lesson(uuid)') IS NULL
     OR (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgenabled <> 'D'
           AND tgname IN ('enforce_course_publication_readiness', 'enforce_enrollment_readiness')) <> 2 THEN
    RAISE EXCEPTION 'Course readiness enforcement is not live; apply and verify it before any activation.';
  END IF;

  SELECT array_agg((e->>'id')::uuid ORDER BY (e->>'position')::integer) INTO v_ids FROM jsonb_array_elements(v_expected) e;
  IF cardinality(v_ids) <> ${n} THEN RAISE EXCEPTION 'Approved lesson list must hold ${n} ids.'; END IF;

  -- Hold the exact rows for the length of this statement so nothing changes between the checks and the writes.
  PERFORM 1 FROM public.courses WHERE id = v_course FOR SHARE;
  PERFORM 1 FROM public.modules WHERE course_id = v_course OR id = v_module FOR UPDATE;
  PERFORM 1 FROM public.content_items WHERE course_id = v_course OR module_id = v_module FOR UPDATE;

  IF NOT EXISTS (SELECT 1 FROM public.courses c WHERE c.id = v_course AND c.published IS TRUE AND c.status = 'published'
                   AND c.instructor_id = v_instructor AND c.title = ${q(course.title)}) THEN
    RAISE EXCEPTION 'Course parent is not in the approved state (published, approved owner, stored title).';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.course_instructors r WHERE r.course_id = v_course AND r.user_id = v_instructor AND r.role = 'instructor') THEN
    RAISE EXCEPTION 'Approved instructor is not on the course roster.';
  END IF;

  IF (SELECT count(*) FROM public.modules m WHERE m.course_id = v_course) <> 1
     OR NOT EXISTS (SELECT 1 FROM public.modules m WHERE m.id = v_module AND m.course_id = v_course
                      AND m.published = false AND m.title = ${q(course.moduleTitle)}) THEN
    RAISE EXCEPTION 'Section is not in the recorded pre-state (one unpublished section with the stored title).';
  END IF;

  SELECT array_agg(ci.id) INTO v_bad FROM public.content_items ci
   WHERE (ci.course_id = v_course OR ci.module_id = v_module) AND ci.id <> ALL (v_ids);
  IF v_bad IS NOT NULL THEN RAISE EXCEPTION 'Lessons outside the approved list exist in this course: %', v_bad; END IF;

  SELECT array_agg((e->>'id')::uuid) INTO v_bad FROM jsonb_array_elements(v_expected) e
   WHERE NOT EXISTS (
     SELECT 1 FROM public.content_items ci
      WHERE ci.id = (e->>'id')::uuid AND ci.course_id = v_course AND ci.module_id = v_module
        AND ci.type::text = 'page' AND ci.published = false
        AND ci.position = (e->>'position')::integer AND ci.title = e->>'title'
        AND md5(ci.settings::text) = e->>'settings_md5'
        AND ci.updated_at = (e->>'updated_at')::timestamptz);
  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION 'Lessons differ from the approved pre-state (changed, moved, missing or already published): %', v_bad;
  END IF;

  IF EXISTS (SELECT 1 FROM public.enrollments en WHERE en.course_id = v_course) THEN
    RAISE EXCEPTION 'Enrollments already exist for a held course; stop and review before activating.';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at, 'row_md5', md5(to_jsonb(ci)::text)) ORDER BY ci.position)
    INTO v_pre_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published, 'row_md5', md5(to_jsonb(m)::text))
    INTO v_pre_module FROM public.modules m WHERE m.id = v_module;

  -- Lessons first, section last: learners see a lesson only once its section is published.
  UPDATE public.content_items SET published = true
   WHERE id = ANY (v_ids) AND course_id = v_course AND module_id = v_module AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> ${n} THEN RAISE EXCEPTION 'Expected to publish ${n} lessons, changed %.', n; END IF;

  UPDATE public.modules SET published = true WHERE id = v_module AND course_id = v_course AND published = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'Expected to publish 1 section, changed %.', n; END IF;

  EXECUTE 'SELECT public.course_has_deliverable_lesson($1)' INTO v_ready USING v_course;
  IF v_ready IS NOT TRUE THEN RAISE EXCEPTION 'Course is still not deliverable after activation.'; END IF;
  IF (SELECT count(*) FROM public.content_items ci WHERE ci.course_id = v_course AND ci.published IS TRUE) <> ${n} THEN
    RAISE EXCEPTION 'Published lesson count is not ${n} after activation.';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at, 'row_md5', md5(to_jsonb(ci)::text)) ORDER BY ci.position)
    INTO v_post_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published, 'row_md5', md5(to_jsonb(m)::text))
    INTO v_post_module FROM public.modules m WHERE m.id = v_module;

  -- Reversible audit snapshot: the stored state before and after, keyed to this activation.
  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_values, new_values)
  VALUES (NULL, '${ACTIVATION_ACTION}', 'courses', v_course,
          jsonb_build_object('module', v_pre_module, 'lessons', v_pre_lessons),
          jsonb_build_object('activation_id', v_activation, 'manifest_version', ${manifest.manifestVersion},
                             'owner_approval_commitment', v_owner_commitment,
                             'served_release', v_served_release, 'independent_qa', btrim(v_independent_qa),
                             'module', v_post_module, 'lessons', v_post_lessons));

  RAISE NOTICE 'Activated % (activation %): ${n} lessons and 1 section published.', v_course, v_activation;
END
$activation$;
`;
}

export function rollbackSql(manifest, course) {
  const n = course.lessons.length;
  const ids = course.lessons.map((l) => q(l.id)).join(', ');
  return `-- ABOUTME: Exact-ID rollback of the latest activation of "${course.title}", restoring only the flags that activation changed.
-- ABOUTME: Generated from docs/lms/release/activation-manifest.json (version ${manifest.manifestVersion}); edit the manifest, not this file.
--
-- A single DO statement: it reads the audit snapshot the activation wrote and compares every row with it.
--   v_mode 'strict' (default): if any lesson or the section was written to since activation, it stops and changes
--     nothing, so a legitimate edit is never overridden. Otherwise it restores the ${n + 1} recorded flags.
--   v_mode 'hide_section_only': emergency hold. It sets only the section back to unpublished, which hides every
--     lesson from learners, leaves the lesson rows exactly as they are and records which rows had drifted.
-- It never deletes anything and never touches the course parent, enrollments or learner progress; their counts
-- are recorded in the audit row so they can be shown unchanged.
DO $rollback$
DECLARE
  v_mode text := 'strict';
  v_reason text := 'REPLACE_WITH_REASON';
  v_course constant uuid := ${q(course.courseId)};
  v_module constant uuid := ${q(course.moduleId)};
  v_ids constant uuid[] := ARRAY[${ids}]::uuid[];
  v_act public.audit_logs%ROWTYPE;
  v_drift uuid[];
  v_module_drift boolean;
  v_before_lessons jsonb; v_after_lessons jsonb; v_before_module jsonb; v_after_module jsonb;
  v_enrollments bigint; v_lesson_progress bigint; v_section_progress bigint;
  v_ready boolean;
  n integer;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);
  PERFORM set_config('lock_timeout', '5s', true);

  IF v_mode NOT IN ('strict', 'hide_section_only') THEN RAISE EXCEPTION 'v_mode must be strict or hide_section_only.'; END IF;
  IF v_reason ~ '^REPLACE_' OR length(btrim(v_reason)) < 8 THEN RAISE EXCEPTION 'Set v_reason to why this course is being rolled back.'; END IF;

  SELECT a.* INTO v_act FROM public.audit_logs a
   WHERE a.action = '${ACTIVATION_ACTION}' AND a.table_name = 'courses' AND a.record_id = v_course
     AND NOT EXISTS (SELECT 1 FROM public.audit_logs r
                      WHERE r.action = '${ROLLBACK_ACTION}' AND r.record_id = v_course
                        AND r.new_values->>'activation_id' = a.new_values->>'activation_id'
                        AND r.new_values->>'mode' = 'strict')
   ORDER BY a.created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No activation of this course is waiting to be rolled back.'; END IF;

  IF (v_act.new_values->'module'->>'id')::uuid IS DISTINCT FROM v_module
     OR (SELECT count(*) FROM jsonb_array_elements(v_act.new_values->'lessons')) <> ${n}
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(v_act.new_values->'lessons') s WHERE (s->>'id')::uuid <> ALL (v_ids)) THEN
    RAISE EXCEPTION 'The audit snapshot does not match the approved section and lesson list.';
  END IF;

  PERFORM 1 FROM public.modules WHERE id = v_module AND course_id = v_course FOR UPDATE;
  PERFORM 1 FROM public.content_items WHERE id = ANY (v_ids) FOR UPDATE;

  -- Intervening writes: any row that no longer equals what the activation left behind.
  SELECT array_agg((s->>'id')::uuid) INTO v_drift FROM jsonb_array_elements(v_act.new_values->'lessons') s
   WHERE NOT EXISTS (
     SELECT 1 FROM public.content_items ci
      WHERE ci.id = (s->>'id')::uuid AND ci.course_id = v_course AND ci.module_id = v_module AND ci.published IS TRUE
        AND ci.updated_at = (s->>'updated_at')::timestamptz AND md5(to_jsonb(ci)::text) = s->>'row_md5');
  v_module_drift := NOT EXISTS (
     SELECT 1 FROM public.modules m WHERE m.id = v_module AND m.course_id = v_course AND m.published IS TRUE
        AND md5(to_jsonb(m)::text) = v_act.new_values->'module'->>'row_md5');

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at) ORDER BY ci.position)
    INTO v_before_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published) INTO v_before_module FROM public.modules m WHERE m.id = v_module;
  SELECT count(*) INTO v_enrollments FROM public.enrollments en WHERE en.course_id = v_course;
  SELECT count(*) INTO v_lesson_progress FROM public.content_item_progressions p WHERE p.content_item_id = ANY (v_ids);
  SELECT count(*) INTO v_section_progress FROM public.module_progressions p WHERE p.module_id = v_module;

  IF v_mode = 'strict' THEN
    IF v_drift IS NOT NULL OR v_module_drift THEN
      RAISE EXCEPTION 'Rows were written to after activation (lessons: %, section changed: %). Nothing was changed. Review those edits, or rerun with v_mode hide_section_only to hide the course without touching them.', coalesce(v_drift::text, 'none'), v_module_drift;
    END IF;
    -- Section first, so learners lose access before any lesson flag moves.
    UPDATE public.modules SET published = (v_act.old_values->'module'->>'published')::boolean
     WHERE id = v_module AND course_id = v_course AND published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'Expected to restore 1 section, changed %.', n; END IF;
    UPDATE public.content_items ci SET published = (s->>'published')::boolean
      FROM jsonb_array_elements(v_act.old_values->'lessons') s
     WHERE ci.id = (s->>'id')::uuid AND ci.id = ANY (v_ids) AND ci.course_id = v_course AND ci.module_id = v_module
       AND ci.published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> ${n} THEN RAISE EXCEPTION 'Expected to restore ${n} lessons, changed %.', n; END IF;
  ELSE
    UPDATE public.modules SET published = false WHERE id = v_module AND course_id = v_course AND published IS TRUE;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n > 1 THEN RAISE EXCEPTION 'Expected to hide at most 1 section, changed %.', n; END IF;
  END IF;

  IF to_regprocedure('public.course_has_deliverable_lesson(uuid)') IS NOT NULL THEN
    EXECUTE 'SELECT public.course_has_deliverable_lesson($1)' INTO v_ready USING v_course;
    IF v_ready IS TRUE THEN RAISE EXCEPTION 'Course is still deliverable to learners after the rollback.'; END IF;
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', ci.id, 'published', ci.published, 'updated_at', ci.updated_at) ORDER BY ci.position)
    INTO v_after_lessons FROM public.content_items ci WHERE ci.id = ANY (v_ids);
  SELECT jsonb_build_object('id', m.id, 'published', m.published) INTO v_after_module FROM public.modules m WHERE m.id = v_module;

  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_values, new_values)
  VALUES (NULL, '${ROLLBACK_ACTION}', 'courses', v_course,
          jsonb_build_object('module', v_before_module, 'lessons', v_before_lessons),
          jsonb_build_object('activation_id', v_act.new_values->>'activation_id', 'mode', v_mode, 'reason', btrim(v_reason),
                             'drifted_lessons', to_jsonb(coalesce(v_drift, ARRAY[]::uuid[])), 'section_drifted', v_module_drift,
                             'enrollments_kept', v_enrollments, 'lesson_progress_rows_kept', v_lesson_progress,
                             'section_progress_rows_kept', v_section_progress,
                             'module', v_after_module, 'lessons', v_after_lessons));

  RAISE NOTICE 'Rolled back % in % mode; enrollments kept: %, progress rows kept: %.', v_course, v_mode, v_enrollments, v_lesson_progress + v_section_progress;
END
$rollback$;
`;
}

export function emitAll(manifest) {
  validateManifest(manifest);
  const files = {};
  [...manifest.courses].sort((a, b) => a.order - b.order).forEach((course) => {
    const stem = `${String(course.order).padStart(2, '0')}-${course.key}`;
    files[`${stem}-activate.sql`] = activationSql(manifest, course);
    files[`${stem}-rollback.sql`] = rollbackSql(manifest, course);
  });
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const value = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
  const manifestPath = value('--manifest', 'docs/lms/release/activation-manifest.json');
  const outDir = value('--out', 'docs/lms/release/activation');
  const files = emitAll(JSON.parse(readFileSync(manifestPath, 'utf8')));
  if (args.includes('--check')) {
    const stale = Object.entries(files).filter(([name, text]) => !existsSync(join(outDir, name)) || readFileSync(join(outDir, name), 'utf8') !== text);
    if (stale.length > 0) { console.error(`Out of date: ${stale.map(([name]) => name).join(', ')}`); process.exit(1); }
    console.log(`${Object.keys(files).length} activation files match the manifest.`);
  } else {
    mkdirSync(outDir, { recursive: true });
    Object.entries(files).forEach(([name, text]) => writeFileSync(join(outDir, name), text));
    console.log(`Wrote ${Object.keys(files).length} files to ${outDir}.`);
  }
}
