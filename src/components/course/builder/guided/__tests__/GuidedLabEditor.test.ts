// ABOUTME: Tests the Guided Lab editor's merge/validation of stage edits.
// ABOUTME: Uses the real AI Game Lab template so saved settings stay renderable.
import { describe, it, expect } from 'vitest';
import { applyStageDraft, stageToDraft } from '../GuidedLabEditor';
import { getGuidedLesson } from '@/components/course/learn/guided/guidedLesson';
import { AI_GAME_LAB_LESSONS } from '@/data/courseTemplates/aiGameLab';
import { AUTHORED_COURSE_TEMPLATES } from '@/data/courseTemplates/googleAiEssentialsCourses';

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
  it('rejects changed cited instructions until references are explicitly reviewed', () => {
    const cited = { guidedLesson: AUTHORED_COURSE_TEMPLATES[5].lessons[4] };
    const draft = stageToDraft(cited.guidedLesson.stage);
    expect(applyStageDraft(cited, { ...draft, instructions: `New introduction\n${draft.instructions}` })).toHaveProperty('error');
  });
  it('saves remapped citations only with valid step numbers and an explicit review', () => {
    const cited = { guidedLesson: AUTHORED_COURSE_TEMPLATES[5].lessons[4] };
    const draft = stageToDraft(cited.guidedLesson.stage);
    const citations = cited.guidedLesson.stage.citations!.map((c) => `${c.instructionIndex + 2} | ${c.label} | ${c.url}`).join('\n');
    const result: any = applyStageDraft(cited, { ...draft, instructions: `New introduction\n${draft.instructions}`, citations, citationsReviewed: true });
    expect(result.settings.guidedLesson.stage.citations[0].instructionIndex).toBe(2);
    expect(result.settings.guidedLesson.stage.citations[0].url).toBe(cited.guidedLesson.stage.citations![0].url);
    expect(applyStageDraft(cited, { ...draft, citations: '999 | Study | https://example.com' })).toHaveProperty('error');
    expect(applyStageDraft(cited, { ...draft, citations: '1 | Study | javascript:alert(1)' })).toHaveProperty('error');
  });
});
