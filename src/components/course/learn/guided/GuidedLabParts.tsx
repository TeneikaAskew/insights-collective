// ABOUTME: Shared presentational pieces of the one Guided Lab renderer: stage hero, progress, media, prompt and checkpoint.
// ABOUTME: Every guided lab (game, college discovery, Course 4) renders through these; only lesson data differs.

import { useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Award, BookOpen, Brain, Bug, Check, CheckCircle2, ChevronDown, Clock, Compass, Copy, FileClock, Gamepad2,
  GraduationCap, Grid3X3, Heart, ImageOff, Layers, Lightbulb, ListChecks, Map as MapIcon, Maximize2, Palette,
  Plus, Rocket, RotateCcw, Search, ShieldCheck, Sparkles, Target, Timer, Users, Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { KNOWN_OPTIONAL_LABS, KNOWN_STAGE_ORDERS } from '@/data/courseTemplates/stageOrders';
import { formatSlides, type GuidedIconName, type GuidedLessonConfig, type GuidedStage } from './guidedLesson';

export const GUIDED_ICONS: Record<GuidedIconName, LucideIcon> = {
  Brain, Grid3X3, ListChecks, Timer, Plus, Lightbulb, Palette, Gamepad2, Bug, Award, Search, Target, Users, Layers,
  ShieldCheck, Compass, Map: MapIcon, Heart, GraduationCap, Wrench, Rocket, Sparkles,
};

export function StageProgress({ config, isCompleted }: { config: GuidedLessonConfig; isCompleted: boolean }) {
  const order = config.stageOrder ?? KNOWN_STAGE_ORDERS[config.workshopId] ?? [];
  const index = order.findIndex((entry) => entry.id === config.stage.id);
  if (index < 0) return null;
  return (
    <nav aria-label={`${config.workshopTitle} stages`} data-testid="guided-stage-progress">
      <p className="text-xs font-bold uppercase tracking-wider text-primary">Stage {index + 1} of {order.length}</p>
      <ol className="mt-2 flex gap-1.5">
        {order.map((entry, i) => (
          <li
            key={entry.id}
            aria-current={i === index ? 'step' : undefined}
            title={entry.title}
            className={cn('h-1.5 flex-1 rounded-full', i < index || (i === index && isCompleted) ? 'bg-primary' : i === index ? 'bg-ss-lav' : 'bg-muted')}
          >
            <span className="sr-only">{entry.title}{i === index ? ' (current)' : ''}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function StageCard({ config, isCompleted }: { config: GuidedLessonConfig; isCompleted: boolean }) {
  const { stage } = config;
  const StageIcon = GUIDED_ICONS[stage.icon] ?? Lightbulb;
  return (
    <section className="rounded-2xl border border-border bg-ss-card-warm p-5 sm:p-6" data-testid="guided-stage-card">
      <div className="mb-4"><StageProgress config={config} isCompleted={isCompleted} /></div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <StageIcon className="h-5 w-5" aria-hidden />
        </span>
        <Badge variant="secondary" className="gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden />{stage.durationMinutes} minutes</Badge>
        <Badge variant="outline">{stage.tool}</Badge>
        {(config.optional ?? KNOWN_OPTIONAL_LABS.has(config.workshopId)) && <Badge variant="outline">Optional lab</Badge>}
        {isCompleted && (
          <Badge className="gap-1.5 bg-ss-good-chip text-ss-good hover:bg-ss-good-chip">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />Checkpoint completed
          </Badge>
        )}
      </div>
      <p className="ss-serif text-xl text-primary mb-2">{config.totalMinutes}-minute guided workshop</p>
      <h2 className="text-xl sm:text-2xl mb-2">Learning objective</h2>
      <p className="text-muted-foreground leading-relaxed">{stage.objective}</p>
      {stage.sources && stage.sources.length > 0 && (
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          <span>Source: {stage.sources.map((s) => `${s.deck}, slide${s.slides.length > 1 ? 's' : ''} ${formatSlides(s.slides)}`).join('; ')}</span>
        </p>
      )}
    </section>
  );
}

export function PendingImportNotice() {
  return (
    <section role="note" data-testid="guided-pending" className="flex gap-3 rounded-2xl border border-border bg-ss-warn-chip p-5" aria-label="Content pending import">
      <FileClock className="h-5 w-5 flex-shrink-0 text-primary" aria-hidden />
      <div className="text-sm leading-relaxed">
        <p className="font-semibold">Draft scaffold — authored content pending import</p>
        <p className="mt-1 text-muted-foreground">
          This stage's structure, timing, and checkpoint are in place. Its final instructions, prompts, and images
          come from the authored content package, which has not been imported yet.
        </p>
      </div>
    </section>
  );
}

export function MediaReference({ stage }: { stage: GuidedStage }) {
  const { illustration } = stage;
  const pending = illustration.assetStatus === 'pending-import' && !illustration.imageUrl;
  const textOnly = illustration.assetStatus === 'text-only-source' && !illustration.imageUrl;
  const source = [illustration.sourceLabel, illustration.capturedAt].filter(Boolean).join(' · ');
  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-card" data-testid="guided-media">
      {pending ? (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 border-b border-dashed border-border bg-muted p-6 text-center">
          <ImageOff className="h-6 w-6 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium">Screenshot slot — authentic image pending import</p>
          <p className="max-w-md text-xs text-muted-foreground">{illustration.alt}</p>
        </div>
      ) : textOnly ? (
        illustration.slideText?.length ? (
          <div className="grid gap-3 border-b border-border bg-muted p-4 sm:p-6" data-testid="guided-slide-text">
            {illustration.slideText.map((card) => (
              <section key={card.slide} aria-label={`Text of source slide ${card.slide}`} className="rounded-xl border border-border bg-card p-4 text-left">
                <p className="text-xs font-semibold text-muted-foreground">Source slide {card.slide}</p>
                <ul className="mt-2 space-y-1.5 text-sm text-foreground">
                  {card.lines.map((line, i) => <li key={i} className="break-words">{line}</li>)}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <div className="border-b border-border bg-muted p-6 text-sm text-muted-foreground" role="img" aria-label={illustration.alt}>
            <p className="font-medium text-foreground">No picture on the original slides</p>
            <p className="mt-1 text-xs">{illustration.sourceLabel}</p>
          </div>
        )
      ) : illustration.imageUrl ? (
        <Dialog>
          <div className="relative">
            <img src={illustration.imageUrl} alt={illustration.alt} className="w-full" />
            <DialogTrigger asChild>
              <Button type="button" size="sm" variant="secondary" className="absolute right-3 top-3 gap-1.5">
                <Maximize2 className="h-4 w-4" aria-hidden />Enlarge
              </Button>
            </DialogTrigger>
          </div>
          <DialogContent className="max-w-5xl">
            <DialogTitle>{illustration.title}</DialogTitle>
            <DialogDescription>{illustration.annotation}</DialogDescription>
            <img src={illustration.imageUrl} alt={illustration.alt} className="w-full rounded-lg" />
          </DialogContent>
        </Dialog>
      ) : (
        <div className="bg-ss-card-warm p-5 sm:p-6" role="img" aria-label={illustration.alt}>
          <div aria-hidden="true">
            <div className="mb-5 flex items-center gap-2 border-b border-border pb-3">
              <span className="h-2.5 w-2.5 rounded-full bg-ss-peach" />
              <span className="h-2.5 w-2.5 rounded-full bg-ss-lav" />
              <span className="ml-2 text-xs font-semibold text-muted-foreground">Illustrated UI walkthrough</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {illustration.steps.map((step, index) => (
                <div key={step} className="rounded-xl border border-border bg-card p-4">
                  <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">{index + 1}</span>
                  <p className="text-sm font-medium">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <figcaption className="border-t border-border p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">{illustration.title}</p>
        <p className="mt-2 text-sm text-muted-foreground">{illustration.annotation}</p>
        {(illustration.imageUrl || textOnly) && source && <p className="mt-2 text-xs text-muted-foreground">Source: {source}</p>}
        {!illustration.imageUrl && !pending && !textOnly && <p className="mt-2 text-xs text-muted-foreground">Illustration, not a current product screenshot.</p>}
      </figcaption>
    </figure>
  );
}

/** Optional extra videos for a stage. Only hosted project media and https attribution links are rendered. */
export function SupplementaryMedia({ stage }: { stage: GuidedStage }) {
  const items = (stage.supplementaryMedia ?? []).filter((item) => item.videoUrl?.startsWith('/__l5e/assets-v1/'));
  if (!items.length) return null;
  return (
    <section className="space-y-4" data-testid="guided-supplementary-media" aria-label="Optional extra material">
      {items.map((item) => (
        <figure key={item.videoUrl} className="overflow-hidden rounded-2xl border border-border bg-card">
          <video
            controls
            preload="none"
            playsInline
            poster={item.posterUrl?.startsWith('/__l5e/assets-v1/') ? item.posterUrl : undefined}
            className="w-full bg-muted"
            aria-label={item.title}
          >
            <source src={item.videoUrl} type="video/mp4" />
          </video>
          <figcaption className="border-t border-border p-5 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Optional extra · {item.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">Source: {item.sourceLabel}</p>
            {item.attribution && /^https:\/\//.test(item.attribution.url) && (
              <a href={item.attribution.url} target="_blank" rel="noopener noreferrer" className="mt-2 block text-sm text-primary underline underline-offset-4 break-words">
                {item.attribution.label}
              </a>
            )}
          </figcaption>
        </figure>
      ))}
    </section>
  );
}

interface PromptCardProps {
  stage: GuidedStage;
  prompt: string;
  personalizedFor: string;
  edited: boolean;
  onChange: (value: string) => void;
  onReset: () => void;
}

export function PromptCard({ stage, prompt, personalizedFor, edited, onChange, onReset }: PromptCardProps) {
  const [showFull, setShowFull] = useState(!stage.promptSummary);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copy = async () => {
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
  return (
    <section aria-labelledby={`prompt-${stage.id}`} data-testid="guided-prompt-card">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 id={`prompt-${stage.id}`} className="text-xl">Your editable prompt</h2>
          <p className="text-sm text-muted-foreground mt-1">Personalized for <strong>{personalizedFor}</strong>. Edit it before copying.</p>
        </div>
        <div className="flex gap-2">
          {edited && (
            <Button type="button" variant="outline" size="sm" onClick={() => { onReset(); setCopied(false); }}>
              <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden />Reset edits
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            {copied ? <Check className="h-4 w-4 mr-1.5" aria-hidden /> : <Copy className="h-4 w-4 mr-1.5" aria-hidden />}
            {copied ? 'Copied' : 'Copy prompt'}
          </Button>
        </div>
      </div>
      {stage.promptSummary && (
        <div className="mb-3 rounded-xl border border-border bg-ss-card-warm p-4">
          <p className="text-sm leading-relaxed">{stage.promptSummary}</p>
          <Button
            type="button" variant="ghost" size="sm" className="mt-2 gap-1.5 px-2"
            aria-expanded={showFull} aria-controls={`full-prompt-${stage.id}`}
            onClick={() => setShowFull((open) => !open)}
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', showFull && 'rotate-180')} aria-hidden />
            {showFull ? 'Hide full prompt' : 'Show full prompt'}
          </Button>
        </div>
      )}
      {showFull && (
        <Textarea
          id={`full-prompt-${stage.id}`}
          aria-label={`Editable ${stage.tool} prompt`}
          value={prompt}
          onChange={(event) => { onChange(event.target.value); setCopied(false); }}
          className="min-h-64 font-mono text-sm leading-relaxed"
          spellCheck
        />
      )}
      <p className="sr-only" aria-live="polite">{copied ? 'Prompt copied to clipboard.' : ''}</p>
      {copyError && <p role="alert" className="mt-2 text-sm text-destructive">{copyError}</p>}
    </section>
  );
}

export function CheckpointCard({ stage, children }: { stage: GuidedStage; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5" aria-labelledby={`output-${stage.id}`} data-testid="guided-checkpoint">
      <p className="text-xs font-bold uppercase tracking-wider text-primary">{stage.evidenceLabel}</p>
      <h2 id={`output-${stage.id}`} className="mt-2 text-xl">Expected-output checkpoint</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stage.expectedOutput}</p>
      {children}
    </section>
  );
}
