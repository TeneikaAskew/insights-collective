// ABOUTME: Reusable interactive guided lesson rendered inside the existing LMS LessonViewer.
// ABOUTME: Personalizes prompts, recovers device-local drafts, and saves completion only from confirmed checkpoints.

import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Award,
  Brain,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Grid3X3,
  Lightbulb,
  ListChecks,
  Palette,
  Plus,
  RotateCcw,
  Timer,
  Search,
  Target,
  Users,
  Layers,
  ShieldCheck,
  Compass,
  Map as MapIcon,
  Heart,
  GraduationCap,
  Wrench,
  Rocket,
  Sparkles,
  BookOpen,
  ChevronDown,
  ImageOff,
  FileClock,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CompletionSource } from '@/utils/progressionStates';
import { cn } from '@/lib/utils';
import {
  contextPrompt,
  formatSlides,
  requiredFieldsComplete,
  resolveGame,
  resolveGuidedPrompt,
  type GuidedIconName,
  type GuidedLessonConfig,
} from './guidedLesson';

const ICONS: Record<GuidedIconName, LucideIcon> = {
  Brain,
  Grid3X3,
  ListChecks,
  Timer,
  Plus,
  Lightbulb,
  Palette,
  Gamepad2,
  Bug,
  Award,
  Search,
  Target,
  Users,
  Layers,
  ShieldCheck,
  Compass,
  Map: MapIcon,
  Heart,
  GraduationCap,
  Wrench,
  Rocket,
  Sparkles,
};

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
  const StageIcon = ICONS[stage.icon] ?? Lightbulb;
  const storageKey = `guided-lesson:${userId || 'guest'}:${config.workshopId}`;
  const [initial] = useState(() => readDraft(storageKey));
  const [gameId, setGameId] = useState(initial.gameId || config.activity?.options[0]?.id || 'custom');
  const [contextValues, setContextValues] = useState<Record<string, string>>(initial.context || {});
  const [showFullPrompt, setShowFullPrompt] = useState(!stage.promptSummary);
  const [customName, setCustomName] = useState(initial.customName || '');
  const [customDescription, setCustomDescription] = useState(initial.customDescription || '');
  const [promptEdits, setPromptEdits] = useState<Record<string, string>>(initial.prompts || {});
  const [fields, setFields] = useState<Record<string, Record<string, string>>>(initial.fields || {});
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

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
    setCopied(false);
  };

  const changeGame = (nextGameId: string) => {
    setGameId(nextGameId);
    setPromptEdits({});
    setCopied(false);
  };

  const changeCustom = (name: string, description: string) => {
    setCustomName(name);
    setCustomDescription(description);
    setPromptEdits({});
    setCopied(false);
  };

  const copyPrompt = async () => {
    setCopyError(null);
    setCopied(false);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setCopyError('Copy was not available. Select the prompt text and copy it manually.');
    }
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
      <section className="rounded-2xl border border-border bg-ss-card-warm p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <StageIcon className="h-5 w-5" aria-hidden />
          </span>
          <Badge variant="secondary" className="gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {stage.durationMinutes} minutes
          </Badge>
          <Badge variant="outline">{stage.tool}</Badge>
          {isCompleted && (
            <Badge className="gap-1.5 bg-ss-good-chip text-ss-good hover:bg-ss-good-chip">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              Checkpoint completed
            </Badge>
          )}
        </div>
        <p className="ss-serif text-xl text-primary mb-2">{config.totalMinutes}-minute guided workshop</p>
        <h2 className="text-xl sm:text-2xl mb-2">Learning objective</h2>
        <p className="text-muted-foreground leading-relaxed">{stage.objective}</p>
        {stage.sources && stage.sources.length > 0 && (
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <BookOpen className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden />
            <span>
              Source:{' '}
              {stage.sources.map((source) => `${source.deck}, slide${source.slides.length > 1 ? 's' : ''} ${formatSlides(source.slides)}`).join('; ')}
            </span>
          </p>
        )}
      </section>

      {stage.contentStatus === 'pending-import' && (
        <section role="note" className="flex gap-3 rounded-2xl border border-border bg-ss-warn-chip p-5" aria-label="Content pending import">
          <FileClock className="h-5 w-5 flex-shrink-0 text-primary" aria-hidden />
          <div className="text-sm leading-relaxed">
            <p className="font-semibold">Draft scaffold — authored content pending import</p>
            <p className="mt-1 text-muted-foreground">
              This stage's structure, timing, and checkpoint are in place. Its final instructions, prompts, and images
              come from the authored content package, which has not been imported yet.
            </p>
          </div>
        </section>
      )}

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

      <figure className="overflow-hidden rounded-2xl border border-border bg-card">
        {stage.illustration.assetStatus === 'pending-import' && !stage.illustration.imageUrl ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 border-b border-dashed border-border bg-muted p-6 text-center">
            <ImageOff className="h-6 w-6 text-muted-foreground" aria-hidden />
            <p className="text-sm font-medium">Screenshot slot — authentic image pending import</p>
            <p className="max-w-md text-xs text-muted-foreground">{stage.illustration.alt}</p>
          </div>
        ) : stage.illustration.imageUrl ? (
          <div>
            <img src={stage.illustration.imageUrl} alt={stage.illustration.alt} className="w-full" />
            {(stage.illustration.sourceLabel || stage.illustration.capturedAt) && (
              <p className="px-5 pt-3 text-xs text-muted-foreground">
                {[stage.illustration.sourceLabel, stage.illustration.capturedAt].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        ) : (
          <div className="bg-ss-card-warm p-5 sm:p-6" role="img" aria-label={stage.illustration.alt}>
            <div aria-hidden="true">
              <div className="mb-5 flex items-center gap-2 border-b border-border pb-3">
                <span className="h-2.5 w-2.5 rounded-full bg-ss-peach" />
                <span className="h-2.5 w-2.5 rounded-full bg-ss-lav" />
                <span className="ml-2 text-xs font-semibold text-muted-foreground">Illustrated UI walkthrough</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {stage.illustration.steps.map((step, index) => (
                  <div key={step} className="rounded-xl border border-border bg-card p-4">
                    <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      {index + 1}
                    </span>
                    <p className="text-sm font-medium">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <figcaption className="border-t border-border p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">{stage.illustration.title}</p>
          <p className="mt-2 text-sm text-muted-foreground">{stage.illustration.annotation}</p>
          {!stage.illustration.imageUrl && stage.illustration.assetStatus !== 'pending-import' && <p className="mt-2 text-xs text-muted-foreground">Illustration, not a current product screenshot.</p>}
        </figcaption>
      </figure>

      <section aria-labelledby={`prompt-${stage.id}`}>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <div>
            <h2 id={`prompt-${stage.id}`} className="text-xl">Your editable prompt</h2>
            <p className="text-sm text-muted-foreground mt-1">Personalized for <strong>{personalizedFor}</strong>. Edit it before copying.</p>
          </div>
          <div className="flex gap-2">
            {promptEdits[stage.id] !== undefined && (
              <Button type="button" variant="outline" size="sm" onClick={() => setPromptEdits((current) => {
                const next = { ...current };
                delete next[stage.id];
                return next;
              })}>
                <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden />Reset edits
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={copyPrompt}>
              {copied ? <Check className="h-4 w-4 mr-1.5" aria-hidden /> : <Copy className="h-4 w-4 mr-1.5" aria-hidden />}
              {copied ? 'Copied' : 'Copy prompt'}
            </Button>
          </div>
        </div>
        {stage.promptSummary && (
          <div className="mb-3 rounded-xl border border-border bg-ss-card-warm p-4">
            <p className="text-sm leading-relaxed">{stage.promptSummary}</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 gap-1.5 px-2"
              aria-expanded={showFullPrompt}
              aria-controls={`full-prompt-${stage.id}`}
              onClick={() => setShowFullPrompt((open) => !open)}
            >
              <ChevronDown className={cn('h-4 w-4 transition-transform', showFullPrompt && 'rotate-180')} aria-hidden />
              {showFullPrompt ? 'Hide full prompt' : 'Show full prompt'}
            </Button>
          </div>
        )}
        {showFullPrompt && (
        <Textarea
          id={`full-prompt-${stage.id}`}
          aria-label={`Editable ${stage.tool} prompt`}
          value={prompt}
          onChange={(event) => {
            setPromptEdits((current) => ({ ...current, [stage.id]: event.target.value }));
            setCopied(false);
          }}
          className="min-h-64 font-mono text-sm leading-relaxed"
          spellCheck
        />
        )}
        <p className="sr-only" aria-live="polite">{copied ? 'Prompt copied to clipboard.' : ''}</p>
        {copyError && <p role="alert" className="mt-2 text-sm text-destructive">{copyError}</p>}
      </section>

      {stage.fallback && (
        <section className="rounded-2xl border border-border bg-ss-warn-chip p-5" aria-labelledby={`fallback-${stage.id}`}>
          <h2 id={`fallback-${stage.id}`} className="text-lg">{stage.fallback.title}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            {stage.fallback.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
          </ol>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5" aria-labelledby={`output-${stage.id}`}>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">{stage.evidenceLabel}</p>
        <h2 id={`output-${stage.id}`} className="mt-2 text-xl">Expected-output checkpoint</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stage.expectedOutput}</p>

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
      </section>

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
