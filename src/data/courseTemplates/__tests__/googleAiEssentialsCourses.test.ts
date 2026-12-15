// ABOUTME: Guards the import of the author's Courses 1, 2, 3 and 5 package into guided-lesson templates.
// ABOUTME: Checks traceability, images and alt text, validation, draft state and that the seed never publishes.

import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { getGuidedLesson } from '@/components/course/learn/guided/guidedLesson';
import content from '../imported/authoritative/remaining_courses_student.json';
import { AUTHORED_COURSE_TEMPLATES, INSTRUCTOR_ACCURACY_FLAGS, LESSON_ASSET_INVENTORY } from '../googleAiEssentialsCourses';
import { buildGuidedCourseSeedSql } from '../guidedCourseSeed';
import { COURSE4_TEMPLATE } from '../googleAiEssentials';

const templates = Object.values(AUTHORED_COURSE_TEMPLATES);

describe('Google AI Essentials Courses 1, 2, 3 and 5', () => {
  it('imports 24 lessons with the package ids, slides, prompts and checkpoints unchanged', () => {
    const lessons = content.courses.flatMap((c) => c.lessons);
    const stages = templates.flatMap((t) => t.lessons.map((l) => l.stage));
    expect(stages).toHaveLength(24);
    stages.forEach((stage, i) => {
      expect(stage.id).toBe(lessons[i].id);
      expect(stage.sources?.[0].slides).toEqual(lessons[i].source_slides);
      expect(stage.promptTemplate).toBe(lessons[i].editable_prompt);
      expect(stage.checkpointLabel).toBe(lessons[i].checkpoint);
    });
  });

  it('passes guided-lesson validation and keeps the verified course titles', () => {
    expect(templates.map((t) => t.title)).toEqual([
      'Understanding AI & Machine Learning', 'Prompt Engineering with Gemini & AI Studio',
      'Responsible AI: Bias, Trust & Human Judgment', 'AI, Automation & Intelligent Workflows',
    ]);
    templates.forEach((t) => t.lessons.forEach((l) => expect(getGuidedLesson({ settings: { guidedLesson: l } } as never)).not.toBeNull()));
  });

  it('gives every image an alt text and source slide, and labels lessons without one', () => {
    const stages = templates.flatMap((t) => t.lessons.map((l) => l.stage));
    const withImage = stages.filter((s) => s.illustration.imageUrl);
    expect(withImage).toHaveLength(20);
    withImage.forEach((s) => {
      expect(s.illustration.alt).toMatch(/slide \d+/);
      expect(s.illustration.sourceLabel).toMatch(/slide \d+/);
    });
    stages.filter((s) => !s.illustration.imageUrl).forEach((s) => expect(s.illustration.assetStatus).toBe('text-only-source'));
  });

  it('labels a lesson text-only only when the verified inventory shows no picture on any of its slides', () => {
    const rows = fs.readFileSync(path.resolve(__dirname, '../imported/authoritative/verified_slide_inventory.csv'), 'utf8').trim().split('\n').slice(1);
    const pictures = new Map(rows.map((r) => { const c = r.split(','); return [Number(c[0]), Number(c[4])]; }));
    const textOnly = templates.flatMap((t) => t.lessons.map((l) => l.stage)).filter((s) => s.illustration.assetStatus === 'text-only-source');
    expect(textOnly.map((s) => s.sources?.[0].slides)).toEqual([[21, 22], [37], [64], [95, 96, 97]]);
    textOnly.forEach((s) => s.sources![0].slides.forEach((slide) => expect(pictures.get(slide)).toBe(0)));
  });

  it('only ever seeds these courses as unpublished drafts, with ids distinct from Course 4', () => {
    templates.forEach((t) => {
      expect(t.published).toBe(false);
      const sql = buildGuidedCourseSeedSql(t);
      expect(sql).not.toMatch(/published = true|, true, 'published'/);
      expect(t.itemIds.some((id) => COURSE4_TEMPLATE.itemIds.includes(id))).toBe(false);
    });
  });
});

import authoritative from '../imported/authoritative/five_course_authoritative_manifest.json';
import { GOOGLE_AI_ESSENTIALS_PATHWAY } from '../googleAiEssentials';

describe('Google AI Essentials pre-seed quality gate', () => {
  it('uses the five distinct authoritative titles everywhere', () => {
    const titles = authoritative.courses.map((c) => c.title);
    expect(new Set(titles).size).toBe(5);
    expect(GOOGLE_AI_ESSENTIALS_PATHWAY.courses.map((c) => c.title)).toEqual(titles);
    expect([1, 2, 3, 5].map((n) => AUTHORED_COURSE_TEMPLATES[n as 1].title)).toEqual([0, 1, 2, 4].map((i) => titles[i]));
    expect(COURSE4_TEMPLATE.title).toBe(titles[3]);
  });

  it('ships no presenter notes or personal chat links to learners', () => {
    const student = JSON.stringify(content);
    expect(student).not.toContain('presenter_note_excerpts');
    const shipped = JSON.stringify(templates);
    for (const text of [student, shipped]) {
      expect(text).not.toMatch(/gemini\.google\.com\/(u\/\d+\/)?app\/[0-9a-f]+/);
      expect(text).not.toMatch(/console\.cloud\.google\.com\/\S*inv=/);
      expect(text).not.toMatch(/AIza[\w-]{20,}|sk-[A-Za-z0-9]{20,}/);
    }
  });

  it('keeps the author-only instructor copy and review notes out of the repository', () => {
    const dir = path.resolve(__dirname, '../imported/authoritative');
    expect(fs.existsSync(path.join(dir, 'remaining_courses_content.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'instructor_review.md'))).toBe(false);
  });

  it('warns that sampling controls are model-specific and offers a supported alternative', () => {
    const stage = AUTHORED_COURSE_TEMPLATES[2].lessons.map((l) => l.stage).find((s) => s.id === 'gae-c2-l06')!;
    const text = stage.instructions.join(' ');
    expect(text).toMatch(/model-specific/);
    expect(text).toMatch(/ignore or fix temperature, top-p and top-k/);
    expect(text).toMatch(/If it does not, compare two runs/);
  });

  it('attributes the Course 5 percentages with their correct scope instead of deleting sourced narrative', () => {
    const lesson = content.courses.flatMap((c) => c.lessons).find((l) => l.id === 'gae-c5-l05')!;
    const text = lesson.student_explanation;
    expect(text).toContain('27 users over two weeks');
    expect(text).toContain('27% of task suspensions took more than two hours before resumption');
    expect(text).toContain('not 27% of work time lost');
    expect(text).toContain('other productive work');
    expect(text).toContain('Swami Sivasubramanian, then AWS VP of AI & Data');
    expect(text).toContain('80% low-value');
    expect(text).toContain('20% more interesting');
    expect(text).toContain('not a universally validated workforce statistic');
    expect(text).toContain('average of one hour per day coding');
    expect(text).toContain('does not mean “seven hours lost”');
    ['15%', '40%', '25%'].forEach((n) => expect(text).not.toContain(n));
    const citations = AUTHORED_COURSE_TEMPLATES[5].lessons[4].stage.citations!;
    expect(citations.map((c) => c.url)).toContain('https://www.erichorvitz.com/CHI_2007_Iqbal_Horvitz.pdf');
    expect(citations.some((c) => c.url.startsWith('https://aws.amazon.com/') && c.instructionIndex === 3)).toBe(true);
    expect(citations.filter((c) => c.instructionIndex === 2)).toHaveLength(2);
  });

  it('preserves useful analogies while correcting probability, reproducibility and factuality claims', () => {
    const text = AUTHORED_COURSE_TEMPLATES[2].lessons[5].stage.instructions.join(' ');
    expect(text).toContain('coffee order');
    expect(text).toContain('cumulative probability mass, not a percentage of the vocabulary');
    expect(text).toContain('do not guarantee identical output');
    expect(text).toContain('does not assure factuality');
    expect(text).toContain('watching someone type an email');
    expect(text).toContain('50–100 tokens');
    expect(text).toContain('does not guarantee faster total completion');
  });

  it('adapts the original active-learning timing for independent learners', () => {
    expect(AUTHORED_COURSE_TEMPLATES[2].lessons[2].stage.instructions.join(' ')).toContain('3 minutes listing');
    expect(AUTHORED_COURSE_TEMPLATES[2].lessons[3].stage.instructions.join(' ')).toContain('5 minutes for a genuine draft');
    expect(AUTHORED_COURSE_TEMPLATES[5].lessons[0].stage.instructions.join(' ')).toContain('Keep the total work identical');
  });

  it('gives learners a plain qualifier for flagged lessons and keeps the flag text instructor-only', () => {
    const flagged = content.courses.flatMap((c) => c.lessons).filter((l) => l.accuracy_flags?.length);
    expect(flagged.length).toBeGreaterThan(0);
    const shipped = JSON.stringify(templates);
    flagged.forEach((l) => {
      const stage = templates.flatMap((t) => t.lessons.map((x) => x.stage)).find((s) => s.id === l.id)!;
      expect(stage.illustration.annotation).toContain('may be out of date');
      expect(INSTRUCTOR_ACCURACY_FLAGS[l.id]).toEqual(l.accuracy_flags);
      l.accuracy_flags.forEach((f) => expect(shipped).not.toContain(f));
    });
    expect(shipped).not.toContain('Instructor review:');
  });

  it('lists every intended asset per lesson and which one renders', () => {
    const missing = LESSON_ASSET_INVENTORY.filter((l) => !l.rendered).map((l) => l.lessonId).sort();
    expect(missing).toEqual(['gae-c1-l03', 'gae-c2-l02', 'gae-c3-l04', 'gae-c5-l01']);
    expect(LESSON_ASSET_INVENTORY.reduce((n, l) => n + l.intended.length, 0)).toBe(37);
  });

  it('uses the distinct authoritative course titles in the raw student export', () => {
    expect(new Set(content.courses.map((c) => c.title)).size).toBe(4);
  });
});
