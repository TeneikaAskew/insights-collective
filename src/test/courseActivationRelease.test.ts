// ABOUTME: Checks the exact-ID course activation and rollback files, their manifest, the release runbook order and the seed order.
// ABOUTME: Static checks only; the SQL's behavior is rehearsed on a disposable local database by scripts/release/rehearse-activation.sh.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUTHORED_COURSE_TEMPLATES } from '@/data/courseTemplates/googleAiEssentialsCourses';
import { COURSE4_TEMPLATE, HBCU_LAB_TEMPLATE } from '@/data/courseTemplates/googleAiEssentials';
import { AI_GAME_LAB_COURSE_ID, AI_GAME_LAB_MODULE_ID } from '@/data/courseTemplates/aiGameLab';
import { buildGuidedCourseSeedSql } from '@/data/courseTemplates/guidedCourseSeed';

const manifestPath = 'docs/lms/release/activation-manifest.json';
const outDir = 'docs/lms/release/activation';
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const emitterPath = path.resolve('scripts/release/emit-course-activation-sql.mjs');
const loadEmitter = () => import(/* @vite-ignore */ emitterPath);
const templates = [...Object.values(AUTHORED_COURSE_TEMPLATES), COURSE4_TEMPLATE, HBCU_LAB_TEMPLATE];
const files = fs.readdirSync(outDir).sort();
const read = (name: string) => fs.readFileSync(path.join(outDir, name), 'utf8');
const code = (sql: string) => sql.split('\n').filter((line) => !line.trimStart().startsWith('--')).join('\n');

describe('activation manifest', () => {
  it('lists exactly the six approved courses, their six sections and 37 lessons', () => {
    expect(manifest.courses).toHaveLength(6);
    expect(manifest.courses.flatMap((c) => c.lessons)).toHaveLength(37);
    expect(new Set(manifest.courses.map((c) => c.courseId))).toEqual(new Set(templates.map((t) => t.id)));
  });

  it('matches every course, section and lesson id and title to the authored templates, in order', () => {
    for (const template of templates) {
      const course = manifest.courses.find((c) => c.courseId === template.id);
      expect(course.title).toBe(template.title);
      expect(course.moduleId).toBe(template.moduleId);
      expect(course.lessons.map((l) => l.id)).toEqual(template.itemIds);
      expect(course.lessons.map((l) => l.title)).toEqual(template.lessons.map((l) => l.stage.title));
    }
  });

  it('activates HBCU Horizons before Course 4, whose bonus link opens it', () => {
    const order = (key: string) => manifest.courses.find((c) => c.key === key).order;
    expect(order('hbcu-horizons')).toBeLessThan(order('course-4'));
  });

  it('refuses a manifest that names the Game Lab, repeats an id or reorders lessons', async () => {
    const { validateManifest } = await loadEmitter();
    const clone = () => JSON.parse(JSON.stringify(manifest));
    expect(() => validateManifest(clone())).not.toThrow();
    const withGame = clone(); withGame.courses[0].courseId = AI_GAME_LAB_COURSE_ID;
    expect(() => validateManifest(withGame)).toThrow(/Game Lab/);
    const withGameSection = clone(); withGameSection.courses[0].moduleId = AI_GAME_LAB_MODULE_ID;
    expect(() => validateManifest(withGameSection)).toThrow(/Game Lab/);
    const repeated = clone(); repeated.courses[1].lessons[0].id = repeated.courses[0].lessons[0].id;
    expect(() => validateManifest(repeated)).toThrow(/twice/);
    const reordered = clone(); reordered.courses[0].lessons.reverse();
    expect(() => validateManifest(reordered)).toThrow(/out of order/);
    const unpinned = clone(); delete unpinned.courses[0].lessons[0].settingsMd5;
    expect(() => validateManifest(unpinned)).toThrow(/checksum/);
  });
});

describe('generated activation and rollback files', () => {
  it('are exactly what the manifest generates: one pair per course', async () => {
    const { emitAll } = await loadEmitter();
    const expected = emitAll(manifest);
    expect(files).toEqual(Object.keys(expected).sort());
    expect(files).toHaveLength(12);
    for (const name of files) expect(read(name)).toBe(expected[name]);
  });

  it('never name the Game Lab and never write a course parent, enrollment or progress row', () => {
    for (const name of files) {
      const sql = code(read(name));
      expect(sql).not.toContain('a17e0000-');
      expect(sql).not.toMatch(/\b(?:DELETE|TRUNCATE|DROP|ALTER|GRANT|REVOKE|CREATE)\b/);
      expect(sql).not.toMatch(/UPDATE public\.(?!content_items\b|modules\b)/);
      expect(sql).not.toMatch(/INSERT INTO public\.(?!audit_logs\b)/);
      // The only column either file ever assigns is the publication flag.
      (sql.match(/UPDATE public\.\w+(?: \w+)? SET [^\n]*/g) ?? []).forEach((update) => expect(update).toMatch(/SET published = [^,]*$/));
    }
  });

  it('activate only allowlisted lesson ids whose stored pre-state matches, as a single statement', () => {
    for (const course of manifest.courses) {
      const sql = code(read(files.find((f) => f.includes(`-${course.key}-activate`))));
      expect(sql.match(/\bDO \$activation\$/g)).toHaveLength(1);
      expect(sql).not.toMatch(/\b(?:BEGIN;|COMMIT;)/);
      const lessonUpdate = sql.split('UPDATE public.content_items')[1].split(';')[0];
      expect(lessonUpdate).toContain('id = ANY (v_ids)');
      expect(lessonUpdate).toContain('published = false');
      for (const lesson of course.lessons) {
        expect(sql).toContain(`"id":"${lesson.id}"`);
        expect(sql).toContain(`"settings_md5":"${lesson.settingsMd5}"`);
        expect(sql).toContain(`"updated_at":"${lesson.updatedAt}"`);
      }
      const otherIds = manifest.courses.filter((c) => c !== course).flatMap((c) => [c.courseId, c.moduleId, ...c.lessons.map((l) => l.id)]);
      otherIds.forEach((id) => expect(sql).not.toContain(id));
      expect(sql).toContain('ci.id <> ALL (v_ids)');
      expect(sql).toContain("md5(ci.settings::text) = e->>'settings_md5'");
      expect(sql).toContain("ci.updated_at = (e->>'updated_at')::timestamptz");
      // Checks come before the first write, and the audit snapshot is written in the same statement.
      expect(sql.indexOf('Enrollments already exist')).toBeLessThan(sql.indexOf('UPDATE public.content_items'));
      expect(sql.indexOf('UPDATE public.content_items')).toBeLessThan(sql.indexOf('UPDATE public.modules'));
      expect(sql).toContain("INSERT INTO public.audit_logs");
    }
  });

  it('refuse to run before readiness enforcement, the served release and independent QA are recorded', () => {
    for (const name of files.filter((f) => f.endsWith('-activate.sql'))) {
      const sql = code(read(name));
      expect(sql).toContain("v_served_release text := 'REPLACE_WITH_VERIFIED_SERVED_COMMIT'");
      expect(sql).toContain("v_independent_qa text := 'REPLACE_WITH_QA_SIGNOFF_REFERENCE'");
      expect(sql).toContain("v_served_release !~ '^[0-9a-f]{40}$'");
      expect(sql).toContain("to_regprocedure('public.course_has_deliverable_lesson(uuid)') IS NULL");
      expect(sql.indexOf('readiness enforcement is not live')).toBeLessThan(sql.indexOf('UPDATE public.'));
    }
  });

  it('roll back only the recorded rows, stop on intervening writes and keep learner records', () => {
    for (const course of manifest.courses) {
      const sql = code(read(files.find((f) => f.includes(`-${course.key}-rollback`))));
      expect(sql).toContain("v_mode text := 'strict'");
      expect(sql).toContain('written to after activation');
      expect(sql.indexOf('written to after activation')).toBeLessThan(sql.indexOf('UPDATE public.'));
      expect(sql).toContain("md5(to_jsonb(ci)::text) = s->>'row_md5'");
      expect(sql).toContain("(v_act.old_values->'module'->>'published')::boolean");
      expect(sql).toContain("FROM jsonb_array_elements(v_act.old_values->'lessons') s");
      expect(sql).toContain('ci.id = ANY (v_ids)');
      course.lessons.forEach((lesson) => expect(sql).toContain(`'${lesson.id}'`));
      expect(sql).toContain("'enrollments_kept', v_enrollments");
      const hideOnly = sql.split('ELSE')[1].split('END IF;')[0];
      expect(hideOnly).toContain('UPDATE public.modules SET published = false');
      expect(hideOnly).not.toContain('content_items');
    }
  });
});

describe('release runbook', () => {
  const runbook = fs.readFileSync('docs/lms/main-project-release-runbook.md', 'utf8');
  const headings = [...runbook.matchAll(/^## (\d+)\. (.+)$/gm)].map((m) => `${m[1]}. ${m[2]}`);

  it('orders migrations, permission tests and CI, independent QA, served release, activation, then learner tests', () => {
    const position = (pattern: RegExp) => headings.findIndex((h) => pattern.test(h));
    const order = [/Database changes/, /Permission tests and CI/, /Independent QA/, /Serve the approved release/, /Exact-ID activation/, /Same-build learner tests/].map(position);
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('no longer carries a section-wide activation or rollback statement', () => {
    expect(runbook).not.toMatch(/UPDATE public\.(?:content_items|modules) SET published/);
    expect(runbook).toContain('docs/lms/release/activation/');
    expect(runbook).toContain('scripts/release/verify-served-frontend.mjs');
  });
});

describe('course seeds', () => {
  it('insert the parent as a draft, never change stored publication flags, and publish the parent last when ready', () => {
    const sql = buildGuidedCourseSeedSql({ ...COURSE4_TEMPLATE, published: true });
    const statements = sql.trim().split('\n\n');
    expect(statements[1]).toMatch(/^INSERT INTO public\.courses .*NULL, false, 'draft', 'open'/);
    expect(sql).not.toMatch(/published = EXCLUDED\.published|status = EXCLUDED\.status/);
    const last = statements[statements.length - 1];
    expect(last).toMatch(/^UPDATE public\.courses c SET published = true, status = 'published'/);
    expect(last).toContain('c.instructor_id IS NOT NULL OR EXISTS (SELECT 1 FROM public.course_instructors');
    expect(last).toContain('m.published = true AND ci.published = true');
    expect(sql.indexOf('INSERT INTO public.content_items')).toBeLessThan(sql.indexOf('UPDATE public.courses'));
  });

  it('leave an unpublished template without any publication statement', () => {
    expect(buildGuidedCourseSeedSql(COURSE4_TEMPLATE)).not.toMatch(/published = true|, true, 'published'|UPDATE public\.courses/);
  });

  it('keep the Game Lab seed script on the same order', () => {
    const script = fs.readFileSync('scripts/emit-ai-game-lab-seed.ts', 'utf8');
    expect(script).toContain("NULL, false, 'draft', 'open', 45,");
    expect(script).not.toMatch(/NULL, true, 'published'|published = true, status = 'published', enrollment_status|published = true, (?:updated_at|settings)/);
    expect(script.indexOf('lines.push(publishCourseWhenReadySql(AI_GAME_LAB_TEMPLATE.id))')).toBeGreaterThan(script.indexOf('INSERT INTO public.content_items'));
  });
});
