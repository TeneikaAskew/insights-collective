// ABOUTME: Verifies guided template recognition, prompt personalization, durations, and required-field gating.
// ABOUTME: Uses the actual AI Game Lab template so the shipped course cannot drift from the tested contract.

import { describe, expect, it } from 'vitest';
import { AI_GAME_LAB_LESSONS, AI_GAME_LAB_TEMPLATE } from '@/data/courseTemplates/aiGameLab';
import { getGuidedLesson, requiredFieldsComplete, resolveGame, resolveGuidedPrompt } from '../guidedLesson';

describe('guided lesson data', () => {
  it('ships five ordered stages totaling 45 minutes with distinct stable ids', () => {
    expect(AI_GAME_LAB_LESSONS.map((lesson) => lesson.stage.id)).toEqual(['imagine', 'design', 'build', 'test', 'showcase']);
    expect(AI_GAME_LAB_LESSONS.map((lesson) => lesson.stage.durationMinutes)).toEqual([7, 8, 15, 10, 5]);
    expect(AI_GAME_LAB_LESSONS.reduce((sum, lesson) => sum + lesson.stage.durationMinutes, 0)).toBe(45);
    expect(new Set(AI_GAME_LAB_LESSONS.map((lesson) => lesson.stage.id)).size).toBe(5);
    expect(AI_GAME_LAB_TEMPLATE.lessons.map((lesson) => lesson.stage.tool)).toEqual([
      'Gemini', 'Google Stitch', 'Google AI Studio', 'Google Antigravity', 'Your portfolio',
    ]);
    expect(AI_GAME_LAB_TEMPLATE.lessons[4].stage.toolUrl).toBe('/portfolio-explorer');
  });

  it('recognizes only valid guided settings and leaves ordinary pages unchanged', () => {
    expect(getGuidedLesson({ settings: { guidedLesson: AI_GAME_LAB_LESSONS[0] } })?.stage.id).toBe('imagine');
    expect(getGuidedLesson({ settings: {} })).toBeNull();
    expect(getGuidedLesson({ settings: { guidedLesson: { version: 1 } } })).toBeNull();
    expect(getGuidedLesson(null)).toBeNull();
  });

  it('personalizes every occurrence for a preset game', () => {
    const config = AI_GAME_LAB_LESSONS[0];
    const game = resolveGame(config, { gameId: 'reaction-rush', customName: '', customDescription: '' });
    const prompt = resolveGuidedPrompt('Build {{gameName}} twice: {{gameName}}. Rules: {{gameDescription}}', game);
    expect(prompt).toBe(`Build Reaction Rush twice: Reaction Rush. Rules: ${game.description}`);
    expect(prompt).not.toContain('{{game');
  });

  it('uses editable custom fields and honest fallbacks when they are blank', () => {
    const config = AI_GAME_LAB_LESSONS[0];
    const custom = resolveGame(config, { gameId: 'custom', customName: '  Shape Sort Sprint  ', customDescription: '  Sort shapes before time runs out.  ' });
    expect(custom.name).toBe('Shape Sort Sprint');
    expect(custom.description).toBe('Sort shapes before time runs out.');
    const blank = resolveGame(config, { gameId: 'custom', customName: '', customDescription: '' });
    expect(blank.name).toBe('My Custom Game');
    expect(blank.description).toContain('simple, original one-screen browser game');
  });

  it('requires the showcase reflection and its minimum length', () => {
    const showcase = AI_GAME_LAB_LESSONS[4].stage;
    expect(requiredFieldsComplete(showcase, { reflection: '' })).toBe(false);
    expect(requiredFieldsComplete(showcase, { reflection: 'too short' })).toBe(false);
    expect(requiredFieldsComplete(showcase, { reflection: 'I built the game and recorded two remaining issues.' })).toBe(true);
    expect(requiredFieldsComplete(AI_GAME_LAB_LESSONS[0].stage, {})).toBe(true);
  });

  it('labels design, code, tests, and reflection as different evidence', () => {
    expect(AI_GAME_LAB_LESSONS[1].stage.evidenceLabel).toContain('not working game code');
    expect(AI_GAME_LAB_LESSONS[2].stage.evidenceLabel).toContain('automated tests have not run');
    expect(AI_GAME_LAB_LESSONS[3].stage.evidenceLabel).toContain('actually saw');
    expect(AI_GAME_LAB_LESSONS[4].stage.evidenceLabel).toContain('your own account');
    expect(AI_GAME_LAB_LESSONS[1].stage.fallback?.title).toContain('cannot export');
  });
});
