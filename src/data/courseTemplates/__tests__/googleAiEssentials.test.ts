// ABOUTME: Tests the Google AI Essentials pathway structure, Course 4 rules, optional labs, and seed gating.
// ABOUTME: Pure data and SQL-text checks; no database access.

import { describe, expect, it } from 'vitest';
import { contextPrompt, formatSlides, getGuidedLesson } from '@/components/course/learn/guided/guidedLesson';
import { AI_GAME_LAB_COURSE_ID, AI_GAME_LAB_LESSONS } from '../aiGameLab';
import { buildGuidedCourseSeedSql } from '../guidedCourseSeed';
import { COURSE4_LESSONS, COURSE4_TEMPLATE, GOOGLE_AI_ESSENTIALS_PATHWAY, HBCU_LAB_TEMPLATE } from '../googleAiEssentials';

describe('Google AI Essentials pathway', () => {
  it('maps five courses onto slides 1–110 without gaps or overlap', () => {
    const { courses } = GOOGLE_AI_ESSENTIALS_PATHWAY;
    expect(courses.map((c) => c.slides)).toEqual([[1, 31], [32, 59], [60, 64], [65, 94], [95, 110]]);
    expect(courses.every((c) => c.published === false)).toBe(true);
    expect(courses.filter((c) => c.status === 'curriculum-scaffold').map((c) => c.order)).toEqual([4]);
  });

  it('gives Course 4 seven required lessons in order, with product fields and no game language', () => {
    expect(COURSE4_LESSONS.map((l) => l.stage.title)).toEqual([
      'Find a Problem Worth Solving', 'Turn Your Idea into a Product Concept', 'Define Features and Inputs',
      'Design the Experience in Google Stitch', 'Build a Working Prototype', 'Test, Improve, and Consider Harm', 'Showcase Your Product',
    ]);
    const lesson = COURSE4_LESSONS[0];
    expect(lesson.activity).toBeUndefined();
    expect(lesson.context?.fields.map((f) => f.label)).toEqual(['Product name', 'Who is it for?', 'Describe the problem/experience']);
    const text = JSON.stringify(COURSE4_LESSONS.map((l) => ({ ...l, bonusLabs: undefined })));
    expect(text).not.toMatch(/game/i);
    COURSE4_LESSONS.forEach((l) => {
      expect(getGuidedLesson({ settings: { guidedLesson: l } } as any)).not.toBeNull();
      expect(l.stage.sources?.[0].slides.every((s) => s >= 65 && s <= 94)).toBe(true);
      expect(l.stage.contentStatus).toBe('imported');
      expect(l.stage.illustration.imageUrl).toMatch(/^\/__l5e\/assets-v1\//);
    });
  });

  it('lists both bonus labs only on the final lesson, outside the required items', () => {
    const withLabs = COURSE4_LESSONS.filter((l) => l.bonusLabs);
    expect(withLabs).toHaveLength(1);
    expect(withLabs[0]).toBe(COURSE4_LESSONS[6]);
    expect(withLabs[0].bonusLabs!.map((b) => [b.durationMinutes, b.status])).toEqual([[45, 'available'], [80, 'available']]);
    expect(withLabs[0].bonusLabs![0].href).toBe(`/courses/${AI_GAME_LAB_COURSE_ID}`);
    expect(COURSE4_TEMPLATE.itemIds).toHaveLength(7);
    expect(COURSE4_TEMPLATE.itemIds).not.toContain(AI_GAME_LAB_COURSE_ID);
  });

  it('keeps the game lab unchanged with its four games plus custom', () => {
    expect(AI_GAME_LAB_LESSONS[0].activity!.options.map((o) => o.name)).toEqual(['Memory Match', 'Tic-Tac-Toe', 'Trivia Quest', 'Reaction Rush', 'Custom Game']);
  });

  it('defines the HBCU lab as six stages totaling 80 minutes, each with an authentic screenshot', () => {
    expect(HBCU_LAB_TEMPLATE.lessons.map((l) => [l.stage.title, l.stage.durationMinutes])).toEqual([
      ['Start with the mission', 10], ['Map the student journey', 12], ['Create the cultural design system', 12],
      ['Refine the matching and mentor screens', 12], ['Build a connected prototype', 20], ['Test, reflect, and showcase', 14],
    ]);
    expect(HBCU_LAB_TEMPLATE.lessons[0].stage.promptTemplate).toContain('You belong somewhere great.');
    HBCU_LAB_TEMPLATE.lessons.forEach((l) => {
      expect(l.stage.illustration.imageUrl).toMatch(/^\/__l5e\/assets-v1\//);
      expect(l.stage.illustration.sourceLabel).toBeTruthy();
    });
  });

  it('personalizes Course 4 prompts and shows a reminder for blank fields', () => {
    const lesson = COURSE4_LESSONS[0];
    const filled = contextPrompt(lesson, { productName: 'Shift Swap', audience: 'student workers', problem: 'missed shifts' });
    expect(filled).toContain('My audience is student workers. The recurring frustration is missed shifts.');
    expect(filled).not.toContain('{{');
    expect(contextPrompt(lesson, {})).toContain('[Who is it for?]');
  });

  it('formats slide ranges compactly', () => {
    expect(formatSlides([67, 68, 69, 72, 94, 93])).toBe('67–69, 72, 93–94');
  });
});

describe('guided course seed', () => {
  it('emits unpublished, idempotent rows for scaffold content', () => {
    const sql = buildGuidedCourseSeedSql(COURSE4_TEMPLATE);
    expect(sql.match(/INSERT INTO public\.content_items/g)).toHaveLength(7);
    expect(sql.match(/ON CONFLICT \(id\) DO UPDATE/g)).toHaveLength(9);
    expect(sql).toContain("NULL, false, 'draft', 'open'");
    expect(sql).not.toMatch(/\b(?:ALTER|GRANT|POLICY|DROP)\b/i);
  });

  it('refuses to publish a template whose content is pending import', () => {
    const pending = { ...COURSE4_TEMPLATE, published: true, lessons: COURSE4_TEMPLATE.lessons.map((l) => ({ ...l, stage: { ...l.stage, contentStatus: 'pending-import' as const } })) };
    expect(() => buildGuidedCourseSeedSql(pending)).toThrow(/pending import/);
  });

  it('rejects mismatched durations', () => {
    expect(() => buildGuidedCourseSeedSql({ ...COURSE4_TEMPLATE, durationMinutes: 45 })).toThrow(/do not equal/);
  });
});
