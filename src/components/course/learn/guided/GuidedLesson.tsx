// ABOUTME: Reusable interactive guided lesson rendered inside the existing LMS LessonViewer.
// ABOUTME: Personalizes prompts, recovers device-local drafts, and saves completion only from confirmed checkpoints.

import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Gamepad2, Sparkles, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CompletionSource } from '@/utils/progressionStates';
import { cn } from '@/lib/utils';
import { CheckpointCard, GUIDED_ICONS as ICONS, MediaReference, PendingImportNotice, PromptCard, StageCard } from './GuidedLabParts';
import {
  contextPrompt,
  requiredFieldsComplete,
  resolveGame,
  resolveGuidedPrompt,
  type GuidedLessonConfig,
} from './guidedLesson';

interface GuidedLessonProps {
  itemId: string;
  config: GuidedLessonConfig;
  isCompleted: boolean;
  userId?: string | null;
  onMarkDone: (itemId: string, source?: CompletionSource) => unknown;
}

interface StoredDraft {
  gameId?: string;
  customName?: string;
  customDescription?: string;
  prompts?: Record<string, string>;
  fields?: Record<string, Record<string, string>>;
  context?: Record<string, string>;
}

function readDraft(storageKey: string): StoredDraft {
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as StoredDraft) : {};
  } catch {
    return {};
  }
}

export function GuidedLesson({ itemId, config, isCompleted, userId, onMarkDone }: GuidedLessonProps) {
  const location = useLocation();
  const { stage } = config;
  const storageKey = `guided-lesson:${userId || 'guest'}:${config.workshopId}`;
  const [initial] = useState(() => readDraft(storageKey));
  const [gameId, setGameId] = useState(initial.gameId || config.activity?.options[0]?.id || 'custom');
  const [contextValues, setContextValues] = useState<Record<string, string>>(initial.context || {});
  const [customName, setCustomName] = useState(initial.customName || '');
  const [customDescription, setCustomDescription] = useState(initial.customDescription || '');
  const [promptEdits, setPromptEdits] = useState<Record<string, string>>(initial.prompts || {});
  const [fields, setFields] = useState<Record<string, Record<string, string>>>(initial.fields || {});
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selection = useMemo(
    () => ({ gameId, customName, customDescription }),
    [gameId, customName, customDescription],
  );
  const game = useMemo(() => resolveGame(config, selection), [config, selection]);
  const generatedPrompt = useMemo(
    () => (config.activity
      ? resolveGuidedPrompt(stage.promptTemplate, game)
      : contextPrompt(config, contextValues)),
    [config, stage.promptTemplate, game, contextValues],
  );
  const personalizedFor = config.activity
    ? game.name
    : (contextValues[config.context?.fields[0]?.id ?? ''] || '').trim() || 'your project';
  const prompt = promptEdits[stage.id] ?? generatedPrompt;
  const stageFields = fields[stage.id] || {};
  const fieldsComplete = requiredFieldsComplete(stage, stageFields);
  const isCustom = !!config.activity && game.option?.id === config.activity.custom.optionId;

  useEffect(() => {
    try {
      const draft: StoredDraft = {
        gameId,
        customName,
        customDescription,
        prompts: promptEdits,
        fields,
        context: contextValues,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // Storage can be unavailable in private browsing; the editor still works for this visit.
    }
  }, [storageKey, gameId, customName, customDescription, promptEdits, fields, contextValues]);

  const changeContext = (fieldId: string, value: string) => {
    setContextValues((current) => ({ ...current, [fieldId]: value }));
    setPromptEdits({});
  };

  const changeGame = (nextGameId: string) => {
    setGameId(nextGameId);
    setPromptEdits({});
  };

  const changeCustom = (name: string, description: string) => {
    setCustomName(name);
    setCustomDescription(description);
    setPromptEdits({});
  };

  const completeCheckpoint = async () => {
    if (!confirmed || !fieldsComplete || !userId || isCompleted) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await onMarkDone(itemId, 'checkpoint');
      if (result === false) throw new Error('Progress was not saved');
    } catch {
      setSaveError('Checkpoint not saved. Your draft is still here; please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8" data-testid={`guided-lesson-${stage.id}`}>
      <StageCard config={config} isCompleted={isCompleted} />

      {stage.contentStatus === 'pending-import' && <PendingImportNotice />}

      {config.context && (
        <section aria-labelledby={`context-${stage.id}`} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 id={`context-${stage.id}`} className="text-xl">{config.context.label}</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">{config.context.helpText}</p>
          <div className="grid gap-4">
            {config.context.fields.map((field) => {
              const id = `context-${stage.id}-${field.id}`;
              const value = contextValues[field.id] || '';
              return (
                <div key={field.id} className="space-y-2">
                  <Label htmlFor={id}>{field.label}</Label>
                  {field.multiline ? (
                    <Textarea id={id} value={value} onChange={(event) => changeContext(field.id, event.target.value)} placeholder={field.placeholder} className="min-h-24" />
                  ) : (
                    <Input id={id} value={value} onChange={(event) => changeContext(field.id, event.target.value)} placeholder={field.placeholder} />
                  )}
                  {field.helpText && <p className="text-xs text-muted-foreground">{field.helpText}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {config.activity && (
      <section aria-labelledby={`activity-${stage.id}`}>
        <div className="mb-4">
          <h2 id={`activity-${stage.id}`} className="text-xl">{config.activity.label}</h2>
          <p className="text-sm text-muted-foreground mt-1">{config.activity.helpText}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={config.activity.label}>
          {config.activity.options.map((option) => {
            const Icon = ICONS[option.icon] ?? Gamepad2;
            const selected = gameId === option.id;
            return (
              <label
                key={option.id}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 transition-colors',
                  selected ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
                )}
              >
                <input
                  type="radio"
                  name={`game-${config.workshopId}`}
                  value={option.id}
                  checked={selected}
                  onChange={() => changeGame(option.id)}
                  className="sr-only"
                />
                <span className="mt-0.5 text-primary"><Icon className="h-5 w-5" aria-hidden /></span>
                <span>
                  <span className="block font-semibold">{option.name}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{option.description}</span>
                </span>
              </label>
            );
          })}
        </div>

        {isCustom && (
          <div className="mt-4 grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="space-y-2">
              <Label htmlFor={`custom-name-${stage.id}`}>{config.activity.custom.nameLabel}</Label>
              <Input
                id={`custom-name-${stage.id}`}
                value={customName}
                onChange={(event) => changeCustom(event.target.value, customDescription)}
                placeholder={config.activity.custom.namePlaceholder}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`custom-description-${stage.id}`}>{config.activity.custom.descriptionLabel}</Label>
              <Textarea
                id={`custom-description-${stage.id}`}
                value={customDescription}
                onChange={(event) => changeCustom(customName, event.target.value)}
                placeholder={config.activity.custom.descriptionPlaceholder}
                className="min-h-28"
              />
            </div>
          </div>
        )}
      </section>
      )}

      <section aria-labelledby={`instructions-${stage.id}`}>
        <h2 id={`instructions-${stage.id}`} className="text-xl mb-3">Your steps in {stage.tool}</h2>
        <ol className="space-y-3">
          {stage.instructions.map((instruction, index) => (
            <li key={instruction} className="flex gap-3 text-sm sm:text-base leading-relaxed">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                {index + 1}
              </span>
              <span>{instruction}</span>
            </li>
          ))}
        </ol>
        <Button asChild className="mt-5 gap-2">
          {stage.toolUrl.startsWith('/') ? (
            <Link to={stage.toolUrl}>Open {stage.tool}<ExternalLink className="h-4 w-4" aria-hidden /></Link>
          ) : (
            <a href={stage.toolUrl} target="_blank" rel="noopener noreferrer">
              Launch {stage.tool}<ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          )}
        </Button>
      </section>

      <MediaReference stage={stage} />

      <PromptCard
        stage={stage}
        prompt={prompt}
        personalizedFor={personalizedFor}
        edited={promptEdits[stage.id] !== undefined}
        onChange={(value) => setPromptEdits((current) => ({ ...current, [stage.id]: value }))}
        onReset={() => setPromptEdits((current) => {
          const next = { ...current };
          delete next[stage.id];
          return next;
        })}
      />

      {stage.fallback && (
        <section className="rounded-2xl border border-border bg-ss-warn-chip p-5" aria-labelledby={`fallback-${stage.id}`}>
          <h2 id={`fallback-${stage.id}`} className="text-lg">{stage.fallback.title}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            {stage.fallback.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
          </ol>
        </section>
      )}

      <CheckpointCard stage={stage}>

        {stage.fields && stage.fields.length > 0 && (
          <div className="mt-5 space-y-5 border-t border-border pt-5">
            {stage.fields.map((field) => {
              const id = `field-${stage.id}-${field.id}`;
              const value = stageFields[field.id] || '';
              const update = (next: string) => setFields((current) => ({
                ...current,
                [stage.id]: { ...(current[stage.id] || {}), [field.id]: next },
              }));
              return (
                <div key={field.id} className="space-y-2">
                  <Label htmlFor={id}>{field.label}{field.required ? ' *' : ''}</Label>
                  {field.multiline ? (
                    <Textarea id={id} value={value} onChange={(event) => update(event.target.value)} placeholder={field.placeholder} className="min-h-32" />
                  ) : (
                    <Input id={id} type={field.inputType || 'text'} value={value} onChange={(event) => update(event.target.value)} placeholder={field.placeholder} />
                  )}
                  {field.helpText && <p className="text-xs text-muted-foreground">{field.helpText}</p>}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5 flex items-start gap-3 rounded-xl bg-muted p-4">
          <Checkbox
            id={`checkpoint-${stage.id}`}
            checked={confirmed}
            onCheckedChange={(value) => setConfirmed(value === true)}
            disabled={isCompleted}
            aria-describedby={`checkpoint-help-${stage.id}`}
          />
          <Label htmlFor={`checkpoint-${stage.id}`} className="cursor-pointer text-sm font-normal leading-relaxed">
            {stage.checkpointLabel}
          </Label>
        </div>
        <p id={`checkpoint-help-${stage.id}`} className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Previous, Continue, scrolling, and visiting this page do not mark it complete. Only your confirmed checkpoint does.
          Prompts and reflection drafts stay on this device; completion is saved to your learner account.
        </p>

        {!userId && !isCompleted && (
          <div className="mt-4 rounded-xl border border-border bg-accent p-4 text-sm">
            <p>You can draft and copy prompts now. Sign in and enroll to save this checkpoint.</p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to="/login" state={{ from: location }}>Sign in to save progress</Link>
            </Button>
          </div>
        )}

        <Button
          type="button"
          className="mt-5 w-full sm:w-auto"
          disabled={!confirmed || !fieldsComplete || !userId || saving || isCompleted}
          onClick={completeCheckpoint}
        >
          <CheckCircle2 className="h-4 w-4 mr-2" aria-hidden />
          {isCompleted ? 'Checkpoint completed' : saving ? 'Saving checkpoint…' : 'Confirm and save checkpoint'}
        </Button>
        {!fieldsComplete && <p className="mt-2 text-xs text-muted-foreground">Complete the required reflection before saving this checkpoint.</p>}
        {saveError && <p role="alert" className="mt-3 text-sm text-destructive">{saveError}</p>}
      </CheckpointCard>

      {config.bonusLabs && config.bonusLabs.length > 0 && (
        <section aria-labelledby={`bonus-${stage.id}`} className="rounded-2xl border border-border bg-ss-card-warm p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden />
            <h2 id={`bonus-${stage.id}`} className="text-xl">Optional bonus labs</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Extra practice after the core lessons. They are separate labs and do not affect completing this course.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {config.bonusLabs.map((lab) => (
              <li key={lab.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Optional</Badge>
                  <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" aria-hidden />{lab.durationMinutes} min</Badge>
                </div>
                <p className="mt-3 font-semibold">{lab.title}</p>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{lab.description}</p>
                {lab.status === 'available' ? (
                  <Button asChild variant="outline" size="sm" className="mt-3 self-start">
                    <Link to={lab.href}>Open bonus lab</Link>
                  </Button>
                ) : (
                  <p className="mt-3 text-xs font-medium text-muted-foreground">Coming soon — content pending import</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
