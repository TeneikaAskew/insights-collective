// ABOUTME: Courses 1, 2, 3 and 5 of Google AI Essentials, mapped verbatim from the student-safe export of the author's package.
// ABOUTME: Uses the existing guided-lesson format; every course stays unpublished until the instructor reviews it.

import type { GuidedIconName, GuidedLessonConfig, GuidedStage } from '@/components/course/learn/guided/guidedLesson';
import content from './imported/authoritative/remaining_courses_student.json';
import { GOOGLE_AI_ESSENTIALS_PATHWAY, SOURCE_DECK } from './googleAiEssentials';
import type { GuidedCourseTemplate } from './guidedCourseSeed';
import { GAE_ASSETS, GAE_SUPPLEMENTARY_MEDIA } from './googleAiEssentialsAssets';
import { withWebsiteDesignResources } from './websiteDesignResources';

const assetUrl = (file: string) => GAE_ASSETS[file]?.url;

const COURSE_ICONS: Record<number, GuidedIconName> = { 1: 'Brain', 2: 'Sparkles', 3: 'ShieldCheck', 5: 'Layers' };
const uuid = (suffix: string) => `a1e55000-0000-4000-8000-${suffix.padStart(12, '0')}`;

type PackageLesson = (typeof content.courses)[number]['lessons'][number];

export const REVIEW_WARNING =
  'Instructor review required: Google controls shown come from the source era and may differ today; verify numeric and vendor claims before public release.';

/**
 * Learners see a plain qualifier when the author flagged dated or unverified claims; the flag text itself is
 * instructor review material (INSTRUCTOR_ACCURACY_FLAGS and the review checklist) and is never rendered.
 */
const reviewNote = (lesson: PackageLesson) =>
  lesson.accuracy_flags?.length
    ? ' Some figures, prices, laws or product details in this lesson come from the source deck and may be out of date; check a current source before relying on them.'
    : '';

/** Instructor-only: author accuracy flags per lesson id. Not rendered in the learner player. */
export const INSTRUCTOR_ACCURACY_FLAGS: Record<string, string[]> = Object.fromEntries(
  content.courses.flatMap((c) => c.lessons.filter((l) => l.accuracy_flags?.length).map((l) => [l.id, [...l.accuracy_flags]])),
);

/** Every source asset each lesson intends to show, with provenance; the player renders only the first one found. */
export const LESSON_ASSET_INVENTORY = content.courses.flatMap((c) =>
  c.lessons.map((l) => ({
    courseNumber: c.course_number,
    lessonId: l.id,
    slides: l.source_slides,
    intended: l.assets.map((a) => ({ file: a.file, slide: a.slide, available: Boolean(assetUrl(a.file)) })),
    rendered: l.assets.find((a) => assetUrl(a.file))?.file ?? null,
  })),
);

function toStage(lesson: PackageLesson, courseNumber: number): GuidedStage {
  const image = lesson.assets.find((a) => assetUrl(a.file));
  const url = image ? assetUrl(image.file) : undefined;
  return {
    id: lesson.id,
    title: lesson.title,
    durationMinutes: lesson.duration_minutes_estimate,
    tool: 'Gemini',
    toolUrl: 'https://gemini.google.com/',
    icon: COURSE_ICONS[courseNumber] ?? 'Lightbulb',
    objective: lesson.objective,
    instructions: [...lesson.student_explanation.split('\n\n'), lesson.guided_activity],
    ...('learner_citations' in lesson && lesson.learner_citations?.length
      ? { citations: lesson.learner_citations } : {}),
    promptSummary: (lesson.editable_prompt.match(/^.*?[.!?](\s|$)/)?.[0] ?? lesson.editable_prompt).trim(),
    promptTemplate: lesson.editable_prompt,
    expectedOutput: lesson.expected_deliverable,
    checkpointLabel: lesson.checkpoint,
    evidenceLabel: 'Your own work. Mark anything you have not verified as a hypothesis.',
    contentStatus: 'imported',
    sources: [{ deck: SOURCE_DECK, slides: lesson.source_slides }],
    fields: [{ id: 'reflection', label: lesson.reflection_question, required: true, minLength: 20, multiline: true, placeholder: 'Write your answer in your own words.', helpText: 'Write at least 20 characters.' }],
    ...(GAE_SUPPLEMENTARY_MEDIA[lesson.id] ? { supplementaryMedia: GAE_SUPPLEMENTARY_MEDIA[lesson.id] } : {}),
    illustration: url
      ? {
          title: `Image from source slide ${image!.slide}`,
          alt: `Original image embedded in slide ${image!.slide} of ${SOURCE_DECK}, used in "${lesson.title}".`,
          annotation: `Extracted image from the slide, not the full slide. Google screens may look different today.${reviewNote(lesson)}`,
          steps: [],
          imageUrl: url,
          sourceLabel: `${SOURCE_DECK}, slide ${image!.slide}`,
        }
      : {
          title: 'Text from the original slides',
          alt: `Slides ${lesson.source_slides.join(', ')} of ${SOURCE_DECK}, used in "${lesson.title}", are text discussion prompts with no picture.`,
          annotation: `The original slides for this lesson contain text only and no picture or video, so their words are shown here as text.${reviewNote(lesson)}`,
          steps: [],
          sourceLabel: `${SOURCE_DECK}, slides ${lesson.source_slides.join(', ')}`,
          assetStatus: 'text-only-source',
          // The export joins the text shapes of a slide with " | "; each shape is kept as its own line, unedited.
          slideText: lesson.slide_text_provenance.map((s) => ({ slide: s.slide, lines: s.text.split(' | ').map((t) => t.trim()).filter(Boolean) })),
        },
  };
}

function toTemplate(courseNumber: 1 | 2 | 3 | 5): GuidedCourseTemplate {
  const pathway = GOOGLE_AI_ESSENTIALS_PATHWAY.courses[courseNumber - 1];
  const source = content.courses.find((c) => c.course_number === courseNumber)!;
  const stages = source.lessons.map((l) => withWebsiteDesignResources(toStage(l, courseNumber)));
  const total = stages.reduce((sum, s) => sum + s.durationMinutes, 0);
  const lessons: GuidedLessonConfig[] = stages.map((stage) => ({
    version: 1,
    workshopId: `google-ai-essentials-course-${courseNumber}`,
    // The package titles every course "AI, Automation & Intelligent Workflows"; the verified pathway title is used instead.
    workshopTitle: pathway.title,
    totalMinutes: total,
    context: {
      label: 'Your notes (optional)',
      helpText: 'Optional notes for yourself while you work through this course. They stay on this device.',
      fields: [{ id: 'learnerFocus', label: 'What do you want to get out of this course?', placeholder: 'For example, spotting where AI shows up in my job', multiline: true }],
    },
    stageOrder: stages.map(({ id, title }) => ({ id, title })),
    stage,
  }));
  return {
    contentVersion: Number(content.package_version) || 1,
    id: pathway.id,
    moduleId: uuid(`c${courseNumber}a1`),
    itemIds: stages.map((_, i) => uuid(`c${courseNumber}${String(i + 1).padStart(2, '0')}`)),
    title: pathway.title,
    description: `Slides ${source.source_slides} of ${SOURCE_DECK}: ${stages.length} guided lessons. ${REVIEW_WARNING}`,
    category: 'ML/AI',
    level: 'Beginner',
    estimatedHours: Math.round((total / 60) * 100) / 100,
    durationMinutes: total,
    tags: ['AI', 'Google AI Essentials', 'Beginner'],
    moduleTitle: pathway.title,
    moduleDescription: `${stages.length} lessons mapped to source slides ${source.source_slides}.`,
    published: false,
    lessons,
  };
}

export const AUTHORED_COURSE_TEMPLATES = { 1: toTemplate(1), 2: toTemplate(2), 3: toTemplate(3), 5: toTemplate(5) } as const;
