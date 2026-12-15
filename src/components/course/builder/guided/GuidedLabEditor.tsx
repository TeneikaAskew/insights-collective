// ABOUTME: Course-builder panel for editing the Guided Lab stage stored in content_items.settings.guidedLesson.
// ABOUTME: Merges edits into the existing settings JSON and validates with getGuidedLesson before saving.

import { useEffect, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { saveGuidedSettings, type GuidedSettingsRow } from '@/services/guidedLabSave';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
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
  citations?: string;
  citationsReviewed?: boolean;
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
    citations: (s.citations ?? []).map((c) => `${c.instructionIndex + 1} | ${c.label} | ${c.url}`).join('\n'),
    citationsReviewed: false,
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
  const citationLines = (d.citations ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
  const citations: NonNullable<GuidedStage['citations']> = [];
  for (const line of citationLines) {
    const [step, label, url, ...extra] = line.split('|').map((part) => part.trim());
    const index = Number(step) - 1;
    if (extra.length || !Number.isInteger(index) || index < 0 || index >= instructions.length || !label || !/^https:\/\/[^\s]+$/.test(url ?? '')) {
      return { error: 'Each citation needs a valid step number, label and https:// link, separated by |.' };
    }
    citations.push({ instructionIndex: index, label, url });
  }
  if (gl.stage.citations?.length && JSON.stringify(instructions) !== JSON.stringify(gl.stage.instructions) && !d.citationsReviewed) {
    return { error: 'Review the citation step numbers after changing instructions, then confirm each reference still supports its step.' };
  }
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
        ...(citations.length || gl.stage.citations?.length ? { citations } : {}),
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
  { key: 'citations', label: 'Learner citations', multiline: true, hint: 'One reference per line: step number | source label | https:// link. Numbers refer to the instruction lines above.' },
];

export function GuidedLabEditor({ item, onSaved }: { item: ContentItem; onSaved?: (row: GuidedSettingsRow) => void }) {
  const { user } = useAuth();
  // Kept only in this mounted editor and account, never a module-global cache shared across sessions.
  const cache = useRef({ userId: user?.id, rows: new Map<string, GuidedSettingsRow>() });
  if (cache.current.userId !== user?.id) cache.current = { userId: user?.id, rows: new Map() };
  const cached = cache.current.rows.get(item.id);
  const initial = cached ?? item;
  const config = getGuidedLesson({ settings: initial.settings } as ContentItem);
  const [settings, setSettings] = useState<Record<string, any>>(initial.settings ?? {});
  const [version, setVersion] = useState<string | null | undefined>(initial.updated_at);
  const [draft, setDraft] = useState<GuidedStageDraft | null>(config ? stageToDraft(config.stage) : null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const identity = `${user?.id ?? ''}:${item.id}`;
  const active = useRef({ identity, generation: 0 });
  if (active.current.identity !== identity) active.current = { identity, generation: active.current.generation + 1 };
  const mounted = useRef(true);
  const inFlight = useRef(new Set<string>());
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  useEffect(() => {
    const cached = cache.current.rows.get(item.id);
    const itemIsNewer = cached && item.updated_at && cached.updated_at && Date.parse(item.updated_at) > Date.parse(cached.updated_at);
    const row = itemIsNewer ? item : cached ?? item;
    const current = row.settings ?? {};
    const c = getGuidedLesson({ settings: current } as ContentItem);
    setSettings(current);
    setVersion(row.updated_at);
    setDraft(c ? stageToDraft(c.stage) : null);
    setStatus(null);
    setSaving(false);
  }, [identity]);

  useEffect(() => {
    // A confirmed normal title/body save advances the row timestamp without changing guided settings.
    // Adopt that version without clearing the instructor's stage draft. Changed settings remain a conflict.
    if (item.updated_at !== undefined && JSON.stringify(item.settings ?? {}) === JSON.stringify(settings)) {
      setVersion(item.updated_at);
      cache.current.rows.set(item.id, { id: item.id, settings, updated_at: item.updated_at });
    }
  }, [item.updated_at, item.settings]);

  if (!config || !draft) return null;

  const save = async () => {
    const saveKey = `${user?.id ?? ''}:${item.id}`;
    if (inFlight.current.has(saveKey)) return setStatus({ kind: 'error', text: 'This lesson still has a save in flight. Wait for it to finish before saving again.' });
    if (!user?.id) return setStatus({ kind: 'error', text: 'Sign in as an authorized instructor before saving.' });
    const result = applyStageDraft(settings, draft);
    if ('error' in result) return setStatus({ kind: 'error', text: result.error });
    const itemId = item.id;
    const owner = user.id;
    const generation = active.current.generation;
    inFlight.current.add(saveKey);
    setSaving(true);
    const saved = await saveGuidedSettings(itemId, settings, version, result.settings);
    inFlight.current.delete(saveKey);
    if (!mounted.current || cache.current.userId !== owner) return;
    if (saved.ok) {
      cache.current.rows.set(itemId, saved.row);
      onSaved?.(saved.row);
    }
    // A→B→A and account changes are separate editor visits, not merely an equal lesson ID.
    if (active.current.generation !== generation) return;
    setSaving(false);
    if (saved.ok === false) return setStatus({ kind: 'error', text: saved.error });
    setSettings(saved.row.settings);
    setVersion(saved.row.updated_at);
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
        const props = { id, value: String(draft[f.key] ?? ''), onChange: (e: any) => setDraft({ ...draft, [f.key]: e.target.value, citationsReviewed: false }) };
        return (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={id}>{f.label}</Label>
            {f.multiline ? <Textarea rows={f.key === 'promptTemplate' ? 8 : 3} {...props} /> : <Input {...props} />}
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        );
      })}
      {!!config.stage.citations?.length && <div className="flex items-start gap-2">
        <Checkbox id="gl-citations-reviewed" checked={!!draft.citationsReviewed} onCheckedChange={(checked) => setDraft({ ...draft, citationsReviewed: checked === true })} />
        <Label htmlFor="gl-citations-reviewed" className="text-sm leading-relaxed">I checked that each citation supports the instruction at its listed step number.</Label>
      </div>}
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
