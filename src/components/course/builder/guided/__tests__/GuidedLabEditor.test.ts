// ABOUTME: Tests the Guided Lab editor's merge/validation of stage edits.
// ABOUTME: Uses the real AI Game Lab template so saved settings stay renderable.
import { describe, it, expect } from 'vitest';
import { applyStageDraft, stageToDraft } from '../GuidedLabEditor';
import { getGuidedLesson } from '@/components/course/learn/guided/guidedLesson';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';

const settings: any = { guidedLesson: AI_GAME_LAB_LESSONS[0] };

describe('applyStageDraft', () => {
  it('merges edits and keeps the lab valid and other settings', () => {
    const d = { ...stageToDraft(settings.guidedLesson.stage), title: 'Dream it', instructions: 'a\n\n b ' };
    const r: any = applyStageDraft({ ...settings, other: 1 }, d);
    expect(r.settings.other).toBe(1);
    expect(r.settings.guidedLesson.stage.instructions).toEqual(['a', 'b']);
    expect(getGuidedLesson({ settings: r.settings } as any)?.stage.title).toBe('Dream it');
  });
  it('rejects empty required fields and bad durations', () => {
    const base = stageToDraft(settings.guidedLesson.stage);
    expect(applyStageDraft(settings, { ...base, checkpointLabel: ' ' })).toHaveProperty('error');
    expect(applyStageDraft(settings, { ...base, durationMinutes: '0' })).toHaveProperty('error');
    expect(applyStageDraft(settings, { ...base, toolUrl: 'javascript:x' })).toHaveProperty('error');
  });
});
