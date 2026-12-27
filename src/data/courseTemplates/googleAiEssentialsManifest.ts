// ABOUTME: Draft structure manifest for the five-course Google AI Essentials pathway (course → lessons → assessments).
// ABOUTME: Every field records its provenance so source-deck content, package proposals and provisional planning stay distinct.

import { AUTHORED_COURSE_TEMPLATES } from './googleAiEssentialsCourses';
import authoritative from './imported/authoritative/five_course_authoritative_manifest.json';
import { COURSE4_TEMPLATE, COURSE4_BONUS_LABS, GOOGLE_AI_ESSENTIALS_PATHWAY } from './googleAiEssentials';

/**
 * - source-deck: taken from the 110-slide deck via an authored package's traceability (Course 4 only today).
 * - package-proposed: listed in five_course_pathway.json of the authored Course 4 package (ChatGPT-authored, not the deck).
 * - author-verified-mapping: lesson title and slide range from the course author's verified mapping of the 110-slide deck.
 * - provisional: planning placeholder written in this repo; must be replaced or confirmed by the course author.
 */
export type Provenance = 'source-deck' | 'package-proposed' | 'author-verified-mapping' | 'provisional';

/** Maps onto existing LMS content: 'page' + settings.guidedLesson for guided, existing quiz/assignment types otherwise. */
export type LessonKind = 'reading' | 'guided-lab' | 'knowledge-check' | 'reflection';

export interface ManifestLesson {
  order: number;
  title: string;
  titleProvenance: Provenance;
  kind: LessonKind;
  /** null until the course author supplies it; never filled with a placeholder. */
  objective: string | null;
  objectiveProvenance: Provenance | null;
  durationMinutes: number | null;
  durationProvenance: Provenance | null;
  /** Inclusive source-deck slide numbers. */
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

/** Author-verified lesson → slide mapping, read verbatim from the author's five_course_authoritative_manifest.json. */
const parseSlides = (text: string): [number, number] => {
  const [from, to] = text.split('-').map(Number);
  return [from, to ?? from];
};

export const VERIFIED_LESSON_MAPPING = Object.fromEntries(
  authoritative.courses
    .filter((c) => c.order !== 4)
    .map((c) => [c.order, c.lessons.map((l) => [l.title, ...parseSlides(l.source_slides)] as [string, number, number])]),
) as Record<1 | 2 | 3 | 5, [string, number, number][]>;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function outlineLessons(n: 1 | 2 | 3 | 5): ManifestLesson[] {
  return AUTHORED_COURSE_TEMPLATES[n].lessons.map(({ stage }, index) => ({
    order: index + 1,
    title: stage.title,
    titleProvenance: 'author-verified-mapping' as const,
    kind: 'guided-lab' as const,
    objective: stage.objective,
    objectiveProvenance: 'package-proposed' as const,
    durationMinutes: stage.durationMinutes,
    durationProvenance: 'package-proposed' as const,
    slides: stage.sources?.[0]?.slides ?? null,
    asset: stage.illustration.imageUrl ? ('imported' as const) : ('none-planned' as const),
    contentStatus: 'imported' as const,
  }));
}

const baseCourse = (n: number) => GOOGLE_AI_ESSENTIALS_PATHWAY.courses[n - 1];

function outlineCourse(n: 1 | 2 | 3 | 5, prerequisites: number[]): ManifestCourse {
  const course = baseCourse(n);
  return {
    order: n,
    id: course.id,
    title: course.title,
    slideSpan: course.slides,
    publication: 'DRAFT',
    prerequisites,
    learnerOutcomes: [],
    lessons: outlineLessons(n),
    assessment: { kind: 'checkpoints-and-reflection', provenance: 'package-proposed', note: 'One learner-confirmed checkpoint and a required reflection per lesson.' },
    optionalLabs: [],
    notes: ['Lesson titles and slide ranges are the author-verified mapping. Lesson content and extracted slide images come from remaining_courses_student.json (presenter notes removed). Instructor review required before publishing.'],
  };
}

const course4Base = baseCourse(4);

export const GOOGLE_AI_ESSENTIALS_MANIFEST = {
  manifestVersion: 3,
  pathway: 'Google AI Essentials',
  sourceDeck: { filename: 'Google AI Essentials v3 compressed.pptx', slideCount: 110, verifiedByAuthor: true, deckBytesInWorkspace: false, mappingPackage: 'imported/authoritative/' },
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
        'Boundary confirmed by the author: Course 3 is 60–64, Course 4 is 65–94. Slide 76 (Harm & Bias) is cross-cutting product evaluation inside Course 4.',
        'Optional labs are chat-authored additions, not deck content.',
      ],
    } satisfies ManifestCourse,
    outlineCourse(5, [2]),
  ] as ManifestCourse[],
  blockedImports: [
    'Four lessons in Courses 1, 2, 3 and 5 have no extracted image (diagram or video slides); full-slide renders were not supplied.',
    'Presenter-note excerpts are kept in the imported JSON for the instructor and are not shown to learners.',
    'Supplemental decks named in supplemental_content_map.json (2026 Interactive Refresh, Week 2 Gemini & AI Studio) are not in this workspace.',
    'Game Lab has no verified screenshots (package flag has_verified_screenshots: false).',
  ],
};
