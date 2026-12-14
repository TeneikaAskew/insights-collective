// ABOUTME: Course-builder panel for editing the Guided Lab stage stored in content_items.settings.guidedLesson.
// ABOUTME: Merges edits into the existing settings JSON and validates with getGuidedLesson before saving.

import { useEffect, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ContentItem } from '@/types/canvas';
import { getGuidedLesson, type GuidedStage } from '@/components/course/learn/guided/guidedLesson';

export interface GuidedStageDraft {
  title: string;
  durationMinutes: string;
  tool: string;
  toolUrl: string;
  objective: string;
  instructions: string;
  promptTemplate: string;
  expectedOutput: string;
  checkpointLabel: string;
  annotation: string;
}

export function stageToDraft(s: GuidedStage): GuidedStageDraft {
  return {
    title: s.title,
    durationMinutes: String(s.durationMinutes),
    tool: s.tool,
    toolUrl: s.toolUrl,
    objective: s.objective,
    instructions: s.instructions.join('\n'),
    promptTemplate: s.promptTemplate,
    expectedOutput: s.expectedOutput,
    checkpointLabel: s.checkpointLabel,
    annotation: s.illustration.annotation,
  };
}

/** Returns merged settings, or an error message when the draft is invalid. */
export function applyStageDraft(
  settings: Record<string, any>,
  d: GuidedStageDraft,
): { settings: Record<string, any> } | { error: string } {
  const minutes = Number(d.durationMinutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) return { error: 'Duration must be a whole number of minutes (1–240).' };
  if (!/^https?:\/\//.test(d.toolUrl) && !d.toolUrl.startsWith('/')) return { error: 'Tool link must start with https:// or /.' };
  const instructions = d.instructions.split('\n').map((l) => l.trim()).filter(Boolean);
  const required: [string, string][] = [['Title', d.title], ['Tool', d.tool], ['Objective', d.objective], ['Prompt', d.promptTemplate], ['Expected output', d.expectedOutput], ['Checkpoint', d.checkpointLabel]];
  const missing = required.find(([, v]) => !v.trim());
  if (missing) return { error: `${missing[0]} is required.` };
  if (!instructions.length) return { error: 'Add at least one instruction line.' };
  const gl = settings.guidedLesson;
  const next = {
    ...settings,
    guidedLesson: {
      ...gl,
      stage: {
        ...gl.stage,
        title: d.title.trim(),
        durationMinutes: minutes,
        tool: d.tool.trim(),
        toolUrl: d.toolUrl.trim(),
        objective: d.objective.trim(),
        instructions,
        promptTemplate: d.promptTemplate,
        expectedOutput: d.expectedOutput.trim(),
        checkpointLabel: d.checkpointLabel.trim(),
        illustration: { ...gl.stage.illustration, annotation: d.annotation.trim() },
      },
    },
  };
  if (!getGuidedLesson({ settings: next } as any)) return { error: 'These edits would make the lab invalid.' };
  return { settings: next };
}

const FIELDS: { key: keyof GuidedStageDraft; label: string; multiline?: boolean; hint?: string }[] = [
  { key: 'title', label: 'Stage title' },
  { key: 'durationMinutes', label: 'Duration (minutes)' },
  { key: 'tool', label: 'Tool name' },
  { key: 'toolUrl', label: 'Tool link' },
  { key: 'objective', label: 'Learning objective', multiline: true },
  { key: 'instructions', label: 'Instructions', multiline: true, hint: 'One step per line.' },
  { key: 'promptTemplate', label: 'Prompt template', multiline: true, hint: 'Use {{gameName}} and {{gameDescription}} for the learner’s chosen game.' },
  { key: 'expectedOutput', label: 'Expected output', multiline: true },
  { key: 'checkpointLabel', label: 'Checkpoint the learner confirms' },
  { key: 'annotation', label: 'Walkthrough annotation', multiline: true },
];

/**
 * Settings saved in this session, by item id. The builder's lesson list is loaded once and not refreshed
 * after a save here, so without this the editor would reopen with, and later save over, the stale copy.
 */
const savedSettings = new Map<string, Record<string, any>>();
export const latestSettings = (item: ContentItem): Record<string, any> =>
  savedSettings.get(item.id) ?? (item as any).settings ?? {};

export function GuidedLabEditor({ item }: { item: ContentItem }) {
  const config = getGuidedLesson({ settings: latestSettings(item) } as ContentItem);
  const [settings, setSettings] = useState<Record<string, any>>(latestSettings(item));
  const [draft, setDraft] = useState<GuidedStageDraft | null>(config ? stageToDraft(config.stage) : null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const activeItemId = useRef(item.id);
  activeItemId.current = item.id;

  useEffect(() => {
    const current = latestSettings(item);
    const c = getGuidedLesson({ settings: current } as ContentItem);
    setSettings(current);
    setDraft(c ? stageToDraft(c.stage) : null);
    setStatus(null);
  }, [item.id]);

  if (!config || !draft) return null;

  const save = async () => {
    const result = applyStageDraft(settings, draft);
    if ('error' in result) return setStatus({ kind: 'error', text: result.error });
    const itemId = item.id;
    setSaving(true);
    // Lost-update guard: the stored settings must still be the version this editor loaded. Another tab or
    // editor that saved in between makes them differ, and saving would overwrite that work.
    const current = await supabase.from('content_items').select('settings').eq('id', itemId).maybeSingle();
    if (current.error || !current.data) {
      setSaving(false);
      return setStatus({ kind: 'error', text: 'Could not load this lesson to save it. Check that you can edit this course.' });
    }
    if (JSON.stringify(current.data.settings ?? {}) !== JSON.stringify(settings ?? {})) {
      setSaving(false);
      return setStatus({ kind: 'error', text: 'This stage was changed somewhere else since you opened it. Reload the page to get the latest version before saving.' });
    }
    const { data, error } = await supabase
      .from('content_items')
      .update({ settings: result.settings } as any)
      .eq('id', itemId)
      .select('id');
    // A save that finishes after the instructor switched lessons must not touch the other lesson's editor.
    if (activeItemId.current !== itemId) return;
    setSaving(false);
    // Row security can reject an update without an error and change zero rows; treat that as a failed save.
    if (error || !data || data.length === 0) {
      return setStatus({ kind: 'error', text: 'Could not save the lab stage. Check that you can edit this course.' });
    }
    savedSettings.set(itemId, result.settings);
    setSettings(result.settings);
    setStatus({ kind: 'ok', text: 'Lab stage saved.' });
  };

  return (
    <section aria-labelledby="guided-lab-editor" className="mt-6 rounded-xl border border-border bg-muted/30 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-5 w-5 text-primary" aria-hidden />
        <h4 id="guided-lab-editor" className="font-display text-lg">Guided lab stage</h4>
      </div>
      <p className="text-sm text-muted-foreground">
        Part of “{config.workshopTitle}”. Learners see these details in the lab; game choices are shared across the workshop.
      </p>
      {FIELDS.map((f) => {
        const id = `gl-${f.key}`;
        const props = { id, value: draft[f.key], onChange: (e: any) => setDraft({ ...draft, [f.key]: e.target.value }) };
        return (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={id}>{f.label}</Label>
            {f.multiline ? <Textarea rows={f.key === 'promptTemplate' ? 8 : 3} {...props} /> : <Input {...props} />}
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        );
      })}
      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save lab stage'}</Button>
        {status && (
          <p role={status.kind === 'error' ? 'alert' : 'status'} className={status.kind === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
            {status.text}
          </p>
        )}
      </div>
    </section>
  );
}
