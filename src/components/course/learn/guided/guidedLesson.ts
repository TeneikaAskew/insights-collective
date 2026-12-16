// ABOUTME: Data contract and pure helpers for reusable checkpoint-based guided lessons.
// ABOUTME: Guided lessons live in content_items.settings.guidedLesson and use existing LMS progress.

import type { ContentItem } from '@/types/canvas';

export type GuidedIconName =
  | 'Brain'
  | 'Grid3X3'
  | 'ListChecks'
  | 'Timer'
  | 'Plus'
  | 'Lightbulb'
  | 'Palette'
  | 'Gamepad2'
  | 'Bug'
  | 'Award'
  | 'Search'
  | 'Target'
  | 'Users'
  | 'Layers'
  | 'ShieldCheck'
  | 'Compass'
  | 'Map'
  | 'Heart'
  | 'GraduationCap'
  | 'Wrench'
  | 'Rocket'
  | 'Sparkles';

/** Content imported from an external authoring package, or a scaffold still waiting for it. */
export type GuidedContentStatus = 'imported' | 'pending-import';

export interface GuidedSourceCitation {
  deck: string;
  slides: number[];
}

export interface GuidedBonusLab {
  id: string;
  title: string;
  durationMinutes: number;
  description: string;
  /** In-app path to the lab course, e.g. /courses/<id>. */
  href: string;
  status: 'available' | 'pending-import';
}

export interface GuidedGameOption {
  id: string;
  name: string;
  description: string;
  icon: GuidedIconName;
}

export interface GuidedTextField {
  id: string;
  label: string;
  placeholder: string;
  helpText?: string;
  required?: boolean;
  minLength?: number;
  multiline?: boolean;
  inputType?: 'text' | 'url';
}

export interface GuidedIllustration {
  title: string;
  alt: string;
  annotation: string;
  steps: string[];
  /** Optional authorized image. Current templates use illustrated walkthroughs instead. */
  imageUrl?: string;
  sourceLabel?: string;
  capturedAt?: string;
  /** 'pending-import' renders a labeled empty screenshot slot instead of a picture. */
  /** pending-import: an authentic image is still to come; text-only-source: the source slides contain no picture. */
  assetStatus?: 'pending-import' | 'text-only-source';
  /** Verbatim text of text-only source slides, one entry per slide and one line per text shape; rendered as native text cards. */
  slideText?: { slide: number; lines: string[] }[];
}

/** Optional extra video shown below the main picture; never required for the checkpoint. */
export interface GuidedSupplementaryMedia {
  title: string;
  /** Plain-language account of what the video shows, for learners who cannot watch it. */
  description: string;
  videoUrl: string;
  posterUrl?: string;
  /** Where the recording came from in the course source. */
  sourceLabel: string;
  /** Maker of the tool or material shown, with its public page. */
  attribution?: { label: string; url: string };
}

export interface GuidedStage {
  id: string;
  title: string;
  durationMinutes: number;
  tool: string;
  toolUrl: string;
  icon: GuidedIconName;
  objective: string;
  instructions: string[];
  /** Public, verified references adjacent to the instruction they support. */
  citations?: { instructionIndex: number; label: string; url: string }[];
  promptTemplate: string;
  expectedOutput: string;
  checkpointLabel: string;
  evidenceLabel: string;
  illustration: GuidedIllustration;
  supplementaryMedia?: GuidedSupplementaryMedia[];
  fallback?: { title: string; instructions: string[] };
  fields?: GuidedTextField[];
  /** Short prompt card text; the full editable prompt sits behind an expander when present. */
  promptSummary?: string;
  sources?: GuidedSourceCitation[];
  contentStatus?: GuidedContentStatus;
}

/** Workshop-wide learner inputs that personalize prompts through {{fieldId}} placeholders. */
export interface GuidedContextConfig {
  label: string;
  helpText: string;
  fields: GuidedTextField[];
}

export interface GuidedLessonConfig {
  version: 1;
  workshopId: string;
  workshopTitle: string;
  totalMinutes: number;
  /** Optional activity picker (game labs). Lessons without one use `context` fields instead. */
  activity?: {
    label: string;
    helpText: string;
    options: GuidedGameOption[];
    custom: {
      optionId: string;
      nameLabel: string;
      namePlaceholder: string;
      descriptionLabel: string;
      descriptionPlaceholder: string;
    };
  };
  context?: GuidedContextConfig;
  /** Ordered stages of the whole lab, for the shared "Stage n of N" progress strip. */
  stageOrder?: { id: string; title: string }[];
  /** Marks a stand-alone optional lab (shows the Optional badge). */
  optional?: boolean;
  stage: GuidedStage;
  /** Optional labs listed after the lesson. They never count toward this course's completion. */
  bonusLabs?: GuidedBonusLab[];
}

export interface GuidedSelection {
  gameId: string;
  customName: string;
  customDescription: string;
}

export function getGuidedLesson(
  item: Pick<ContentItem, 'settings'> | null | undefined,
): GuidedLessonConfig | null {
  const value = item?.settings?.guidedLesson;
  if (
    !value ||
    value.version !== 1 ||
    typeof value.workshopId !== 'string' ||
    typeof value.workshopTitle !== 'string' ||
    !value.stage ||
    typeof value.stage.id !== 'string' ||
    typeof value.stage.promptTemplate !== 'string' ||
    !(Array.isArray(value.activity?.options) || Array.isArray(value.context?.fields))
  ) {
    return null;
  }
  return value as GuidedLessonConfig;
}

export function isGuidedLessonItem(item: Pick<ContentItem, 'settings'> | null | undefined): boolean {
  return getGuidedLesson(item) !== null;
}

export function resolveGame(config: GuidedLessonConfig, selection: GuidedSelection) {
  const options = config.activity?.options ?? [];
  const option = options.find((entry) => entry.id === selection.gameId) ?? options[0];
  const isCustom = !!config.activity && option?.id === config.activity.custom.optionId;
  return {
    option,
    name: isCustom
      ? selection.customName.trim() || 'My Custom Game'
      : option?.name || 'My Browser Game',
    description: isCustom
      ? selection.customDescription.trim()
        || 'A simple, original one-screen browser game with a clear goal, rules, and a results screen.'
      : option?.description || 'A simple browser game.',
  };
}

export function resolveGuidedPrompt(template: string, game: { name: string; description: string }): string {
  return template
    .split('{{gameName}}').join(game.name)
    .split('{{gameDescription}}').join(game.description);
}

/** Replaces each {{key}} with its value; blank values become a visible [Label] reminder. */
export function resolvePromptVariables(
  template: string,
  values: Record<string, string>,
  labels: Record<string, string> = {},
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = (values[key] ?? '').trim();
    if (value) return value;
    return labels[key] ? `[${labels[key]}]` : match;
  });
}

export function contextPrompt(config: GuidedLessonConfig, values: Record<string, string>): string {
  const labels = Object.fromEntries((config.context?.fields ?? []).map((f) => [f.id, f.label]));
  return resolvePromptVariables(config.stage.promptTemplate, values, labels);
}

export function requiredFieldsComplete(stage: GuidedStage, values: Record<string, string>): boolean {
  return (stage.fields ?? []).every((field) => {
    if (!field.required) return true;
    const value = (values[field.id] ?? '').trim();
    return value.length >= (field.minLength ?? 1);
  });
}

/** Formats slide numbers compactly: [1,2,3,7] -> "1–3, 7". */
export function formatSlides(slides: number[]): string {
  const sorted = [...new Set(slides)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const start = sorted[i];
    while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i += 1;
    parts.push(start === sorted[i] ? `${start}` : `${start}–${sorted[i]}`);
  }
  return parts.join(', ');
}
