// ABOUTME: Draft structure manifest for the five-course Google AI Essentials pathway (course → lessons → assessments).
// ABOUTME: Every field records its provenance so source-deck content, package proposals and provisional planning stay distinct.

import pathwayPackage from './imported/five_course_pathway.json';
import { COURSE4_TEMPLATE, COURSE4_BONUS_LABS, GOOGLE_AI_ESSENTIALS_PATHWAY } from './googleAiEssentials';

/**
 * - source-deck: taken from the 110-slide deck via an authored package's traceability (Course 4 only today).
 * - package-proposed: listed in five_course_pathway.json of the authored Course 4 package (ChatGPT-authored, not the deck).
 * - provisional: planning placeholder written in this repo; must be replaced or confirmed by the course author.
 */
export type Provenance = 'source-deck' | 'package-proposed' | 'provisional';

/** Maps onto existing LMS content: 'page' + settings.guidedLesson for guided, existing quiz/assignment types otherwise. */
export type LessonKind = 'reading' | 'guided-lab' | 'knowledge-check' | 'reflection';

export interface ManifestLesson {
  order: number;
  title: string;
  titleProvenance: Provenance;
  kind: LessonKind;
  objective: string;
  objectiveProvenance: Provenance;
  durationMinutes: number;
  durationProvenance: Provenance;
  /** null until source_traceability for this course is supplied. */
  slides: number[] | null;
  /** Screenshot slot: authentic image imported, or waiting for a supplied asset. */
  asset: 'imported' | 'pending-supplied-asset' | 'none-planned';
  contentStatus: 'imported' | 'needs-authoring';
}

export interface ManifestCourse {
  order: number;
  id: string;
  title: string;
  slideSpan: [number, number];
  publication: 'DRAFT';
  prerequisites: number[];
  learnerOutcomes: { text: string; provenance: Provenance }[];
  lessons: ManifestLesson[];
  assessment: { kind: 'knowledge-check' | 'checkpoints-and-reflection'; provenance: Provenance; note: string };
  optionalLabs: { title: string; durationMinutes: number; href: string; countsTowardCompletion: false }[];
  notes: string[];
}

const PROVISIONAL_MINUTES = 10;
const pkg = (n: number) => pathwayPackage.courses.find((c) => c.number === n)!;

function outlineLessons(n: number): ManifestLesson[] {
  return pkg(n).proposed_lessons.map((title, index) => {
    const isCheck = /knowledge check|checklist|challenge/i.test(title);
    const isLab = /lab|challenge/i.test(title);
    return {
      order: index + 1,
      title,
      titleProvenance: 'package-proposed' as const,
      kind: isCheck && !isLab ? 'knowledge-check' : isLab ? 'guided-lab' : 'reading',
      objective: `Provisional: learners can explain and apply "${title}" using examples from the source slides.`,
      objectiveProvenance: 'provisional' as const,
      durationMinutes: PROVISIONAL_MINUTES,
      durationProvenance: 'provisional' as const,
      slides: null,
      asset: 'pending-supplied-asset' as const,
      contentStatus: 'needs-authoring' as const,
    };
  });
}

const OUTCOMES: Record<number, string[]> = {
  1: ['Describe what AI and machine learning are and how models learn from data.', 'Tell AI apart from rule-based automation in everyday tools.'],
  2: ['Write and refine prompts with a Context → Instruct → Refine pattern.', 'Use Google AI Studio settings and structured output, and recognize hallucinations.'],
  3: ['Identify bias, privacy, misinformation and hallucination risks.', 'Apply a responsible-AI checklist before trusting or shipping an AI output.'],
  5: ['Spot work that is worth automating and map it into a workflow.', 'Combine AI and automation while keeping human review where it matters.'],
};

const baseCourse = (n: number) => GOOGLE_AI_ESSENTIALS_PATHWAY.courses[n - 1];

function outlineCourse(n: number, prerequisites: number[]): ManifestCourse {
  const course = baseCourse(n);
  return {
    order: n,
    id: course.id,
    title: course.title,
    slideSpan: course.slides,
    publication: 'DRAFT',
    prerequisites,
    learnerOutcomes: OUTCOMES[n].map((text) => ({ text, provenance: 'provisional' as const })),
    lessons: outlineLessons(n),
    assessment: { kind: 'knowledge-check', provenance: 'provisional', note: 'Short quiz built with the existing quiz type once lessons are authored.' },
    optionalLabs: [],
    notes: ['Lesson titles come from the Course 4 package pathway file; per-lesson slide mapping and content need the deck or a traceability file.'],
  };
}

const course4Base = baseCourse(4);

export const GOOGLE_AI_ESSENTIALS_MANIFEST = {
  manifestVersion: 1,
  pathway: 'Google AI Essentials',
  sourceDeck: { filename: 'Google AI Essentials v3 compressed.pptx', slideCount: 110, accessibleInWorkspace: false },
  publication: 'DRAFT' as const,
  courses: [
    outlineCourse(1, []),
    outlineCourse(2, [1]),
    outlineCourse(3, [1]),
    {
      order: 4,
      id: course4Base.id,
      title: course4Base.title,
      slideSpan: course4Base.slides,
      publication: 'DRAFT',
      prerequisites: [2, 3],
      learnerOutcomes: [
        { text: 'Move from a real user problem to a concept, features, a Stitch design, a working prototype and a showcase.', provenance: 'source-deck' },
      ],
      lessons: COURSE4_TEMPLATE.lessons.map((lesson, index) => ({
        order: index + 1,
        title: lesson.stage.title,
        titleProvenance: 'source-deck',
        kind: lesson.stage.fields?.length ? 'reflection' : 'guided-lab',
        objective: lesson.stage.objective,
        objectiveProvenance: 'source-deck',
        durationMinutes: lesson.stage.durationMinutes,
        durationProvenance: 'package-proposed',
        slides: lesson.stage.sources?.[0]?.slides ?? null,
        asset: lesson.stage.illustration.imageUrl ? 'imported' : 'pending-supplied-asset',
        contentStatus: 'imported',
      })),
      assessment: { kind: 'checkpoints-and-reflection', provenance: 'package-proposed', note: 'Seven learner-confirmed checkpoints plus a required showcase reflection.' },
      optionalLabs: COURSE4_BONUS_LABS.map((lab) => ({ title: lab.title, durationMinutes: lab.durationMinutes, href: lab.href, countsTowardCompletion: false as const })),
      notes: [
        'Package traceability cites slides 65–68 for the first lessons, overlapping Course 3 (60–66). Confirm the boundary.',
        'Optional labs are chat-authored additions, not deck content.',
      ],
    } satisfies ManifestCourse,
    outlineCourse(5, [2]),
  ] as ManifestCourse[],
  blockedImports: [
    'The 110-slide source deck is not in this workspace, so Courses 1, 2, 3 and 5 have no per-lesson slide mapping, content or screenshots.',
    'Supplemental decks named in supplemental_content_map.json (2026 Interactive Refresh, Week 2 Gemini & AI Studio) are not in this workspace.',
    'Game Lab has no verified screenshots (package flag has_verified_screenshots: false).',
  ],
};
