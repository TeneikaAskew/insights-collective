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
  | 'Award';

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
  promptTemplate: string;
  expectedOutput: string;
  checkpointLabel: string;
  evidenceLabel: string;
  illustration: GuidedIllustration;
  fallback?: { title: string; instructions: string[] };
  fields?: GuidedTextField[];
}

export interface GuidedLessonConfig {
  version: 1;
  workshopId: string;
  workshopTitle: string;
  totalMinutes: number;
  activity: {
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
  stage: GuidedStage;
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
    !Array.isArray(value.activity?.options)
  ) {
    return null;
  }
  return value as GuidedLessonConfig;
}

export function isGuidedLessonItem(item: Pick<ContentItem, 'settings'> | null | undefined): boolean {
  return getGuidedLesson(item) !== null;
}

export function resolveGame(config: GuidedLessonConfig, selection: GuidedSelection) {
  const option = config.activity.options.find((entry) => entry.id === selection.gameId)
    ?? config.activity.options[0];
  const isCustom = option?.id === config.activity.custom.optionId;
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

export function requiredFieldsComplete(stage: GuidedStage, values: Record<string, string>): boolean {
  return (stage.fields ?? []).every((field) => {
    if (!field.required) return true;
    const value = (values[field.id] ?? '').trim();
    return value.length >= (field.minLength ?? 1);
  });
}
