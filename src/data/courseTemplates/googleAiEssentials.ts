// ABOUTME: Google AI Essentials pathway: five courses mapped to the 110-slide source deck, plus two optional labs.
// ABOUTME: Course 4 and HBCU Horizons content is mapped verbatim from the authored packages in ./imported.

import type {
  GuidedBonusLab,
  GuidedContextConfig,
  GuidedIconName,
  GuidedLessonConfig,
  GuidedStage,
  GuidedTextField,
} from '@/components/course/learn/guided/guidedLesson';
import course4Manifest from './imported/course4_manifest.json';
import hbcuContent from './imported/hbcu_lab_content.json';
import c4Slide068 from '@/assets/guided-labs/course4_slide068_picture01.png.asset.json';
import c4Slide070 from '@/assets/guided-labs/course4_slide070_picture04.png.asset.json';
import c4Slide079 from '@/assets/guided-labs/course4_slide079_picture01.png.asset.json';
import c4Slide088 from '@/assets/guided-labs/course4_slide088_picture01.png.asset.json';
import c4Slide090 from '@/assets/guided-labs/course4_slide090_picture01.png.asset.json';
import c4Slide091 from '@/assets/guided-labs/course4_slide091_picture01.png.asset.json';
import hbcuConceptBoard from '@/assets/guided-labs/hbcu_concept_board.webp.asset.json';
import hbcuDiscoverProfile from '@/assets/guided-labs/hbcu_discover_profile.webp.asset.json';
import hbcuCoachNia from '@/assets/guided-labs/hbcu_coach_nia_prototype.webp.asset.json';
import { AI_GAME_LAB_COURSE_ID } from './aiGameLab';
import type { GuidedCourseTemplate } from './guidedCourseSeed';
import { withWebsiteDesignResources } from './websiteDesignResources';

export const SOURCE_DECK = 'Google AI Essentials deck';
export const SOURCE_DECK_SLIDE_COUNT = 110;

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const uuid = (suffix: string) => `a1e55000-0000-4000-8000-${suffix.padStart(12, '0')}`;

export type PathwayCourseStatus = 'outline' | 'curriculum-scaffold';

export interface PathwayCourse {
  order: number;
  id: string;
  title: string;
  slides: [number, number];
  status: PathwayCourseStatus;
  /** Lesson titles from the authored package's five_course_pathway.json (Course 4: its seven core lessons). */
  outline: string[];
  published: false;
}

export const GOOGLE_AI_ESSENTIALS_PATHWAY = {
  id: 'google-ai-essentials',
  title: 'Google AI Essentials',
  courses: [
    {
      order: 1, id: uuid('c1'), title: 'Understanding AI & Machine Learning', slides: [1, 31], status: 'outline', published: false,
      outline: ['AI in everyday life', 'AI or automation?', 'Types of learning', 'Large language models', 'Search and prediction', 'Knowledge check'],
    },
    {
      order: 2, id: uuid('c2'), title: 'Prompt Engineering with Gemini & AI Studio', slides: [32, 59], status: 'outline', published: false,
      outline: ['AI and authenticity', 'Context → Instruct → Refine', 'Prompt improvement lab', 'Everyday productivity', 'AI Studio settings', 'Structured output and hallucinations'],
    },
    {
      order: 3, id: uuid('c3'), title: 'Responsible AI: Bias, Trust & Human Judgment', slides: [60, 64], status: 'outline', published: false,
      outline: ['Deepfakes and misinformation', 'Hallucinations', 'Bias and privacy', 'Design risks', 'Responsible AI checklist'],
    },
    {
      order: 4, id: uuid('c4'), title: 'Build Your First AI Product', slides: [65, 94], status: 'curriculum-scaffold', published: false,
      outline: [
        'Find a Problem Worth Solving', 'Turn Your Idea into a Product Concept', 'Define Features and Inputs',
        'Design the Experience in Google Stitch', 'Build a Working Prototype', 'Test, Improve, and Consider Harm', 'Showcase Your Product',
      ],
    },
    {
      order: 5, id: uuid('c5'), title: 'AI, Automation & Intelligent Workflows', slides: [95, 110], status: 'outline', published: false,
      outline: ['Automation fundamentals', 'Context switching', 'Business workflows', 'AI in hiring processes', 'AI and automation together', 'Workflow challenge'],
    },
  ] as PathwayCourse[],
};

/* ------------------------- shared import mapping ------------------------- */

const ICON_MAP: Record<string, GuidedIconName> = {
  target: 'Target', lightbulb: 'Lightbulb', 'list-checks': 'ListChecks', 'panels-top-left': 'Layers',
  'code-2': 'Wrench', 'shield-check': 'ShieldCheck', award: 'Award', route: 'Map', palette: 'Palette',
};

const firstSentence = (text: string) => (text.match(/^.*?[.!?](\s|$)/)?.[0] ?? text).trim();

const reflectionField: GuidedTextField = {
  id: 'reflection', label: 'Your reflection', required: true, minLength: 20, multiline: true,
  placeholder: 'What did you build, what did you actually test, what is still simulated or missing, and what would you change next?',
  helpText: 'Write at least 20 characters. Describe only what you actually built and checked.',
};
const projectUrlField: GuidedTextField = {
  id: 'projectUrl', label: 'Project link (optional)', placeholder: 'Leave blank for a local project', inputType: 'url', helpText: 'Use only a link you created.',
};

/* ---------------------------- Course 4 ---------------------------- */

const COURSE4 = GOOGLE_AI_ESSENTIALS_PATHWAY.courses[3];
const C4_SOURCE = `${course4Manifest.source.primary}`;

const productContext: GuidedContextConfig = {
  label: 'Your product',
  helpText: 'These answers personalize every prompt in this course. They stay on this device.',
  fields: [
    { id: 'productName', label: 'Product name', placeholder: 'For example, Portfolio Pilot' },
    { id: 'audience', label: 'Who is it for?', placeholder: 'For example, career pivoters building a data science portfolio' },
    {
      id: 'problem', label: 'Describe the problem/experience', multiline: true,
      placeholder: 'For example, people changing careers have no relevant projects to show employers and do not know where to start.',
    },
  ],
};

/** Package placeholders that map to the shared product fields; others stay for the learner to fill. */
const C4_TOKENS: Record<string, string> = {
  '[PRODUCT NAME]': '{{productName}}', '[WHO]': '{{audience}}', '[AUDIENCE]': '{{audience}}', '[YOUR AUDIENCE]': '{{audience}}',
  '[USERS]': '{{audience}}', '[PROBLEM]': '{{problem}}', '[YOUR PROBLEM]': '{{problem}}',
};
const mapC4Prompt = (prompt: string) => Object.entries(C4_TOKENS).reduce((acc, [from, to]) => acc.split(from).join(to), prompt);

const C4_IMAGES: Record<string, { url: string }> = {
  'slide068_picture01.png': c4Slide068, 'slide070_picture04.png': c4Slide070, 'slide079_picture01.png': c4Slide079,
  'slide088_picture01.png': c4Slide088, 'slide090_picture01.png': c4Slide090, 'slide091_picture01.png': c4Slide091,
};

const C4_TOOLS: Record<string, [string, string]> = {
  problem: ['Gemini', 'https://gemini.google.com/'], ideate: ['Gemini', 'https://gemini.google.com/'], features: ['Gemini', 'https://gemini.google.com/'],
  stitch: ['Google Stitch', 'https://stitch.withgoogle.com/'], prototype: ['Google AI Studio', 'https://aistudio.google.com/apps'],
  test: ['Google AI Studio', 'https://aistudio.google.com/apps'], showcase: ['Your portfolio', '/portfolio-explorer'],
};

const C4_EVIDENCE: Record<string, string> = {
  reflection: 'Reflection — your own account of the problem and evidence.',
  prompt: 'Planning output — a written concept, not a design or working code yet.',
  lab: 'Hands-on result — count only what you actually saw work.',
};

const course4Stages: GuidedStage[] = course4Manifest.lessons.map((lesson) => {
  const [tool, toolUrl] = C4_TOOLS[lesson.id];
  const prompt = mapC4Prompt(lesson.prompt);
  return withWebsiteDesignResources({
    id: lesson.id,
    // The pathway brief names this lesson without "the"; the package wording is otherwise kept verbatim.
    title: lesson.id === 'features' ? 'Define Features and Inputs' : lesson.title,
    durationMinutes: lesson.min,
    tool,
    toolUrl,
    icon: ICON_MAP[lesson.icon] ?? 'Lightbulb',
    objective: lesson.objective,
    instructions: [lesson.instructions],
    promptSummary: firstSentence(prompt),
    promptTemplate: prompt,
    expectedOutput: lesson.objective,
    checkpointLabel: lesson.checkpoint,
    evidenceLabel: C4_EVIDENCE[lesson.kind] ?? C4_EVIDENCE.lab,
    contentStatus: 'imported',
    // Slides 93–94 close the authoritative 65–94 span but are visual-only with no extractable text or image
    // (verified_slide_inventory.csv), so they are cited on the showcase lesson and contribute no content.
    sources: [{ deck: C4_SOURCE, slides: lesson.id === 'showcase' ? [...lesson.slides, 93, 94] : lesson.slides }],
    fields: lesson.id === 'showcase' ? [projectUrlField, reflectionField] : undefined,
    illustration: {
      title: `Example from the source deck (slide ${lesson.image.slice(5, 8).replace(/^0/, '')})`,
      alt: `Slide screenshot ${lesson.image} from ${C4_SOURCE}, used as a historical example for "${lesson.title}".`,
      annotation: 'Authentic 2025-era slide screenshot. Google menus may look different today.',
      steps: [],
      imageUrl: C4_IMAGES[lesson.image]?.url,
      sourceLabel: `${C4_SOURCE}, ${lesson.image}`,
    },
  });
});

const HBCU_COURSE_ID = uuid('b2');

export const COURSE4_BONUS_LABS: GuidedBonusLab[] = [
  {
    id: 'ai-game-lab', title: 'Build Your First AI Game', durationMinutes: 45, status: 'available',
    href: `/courses/${AI_GAME_LAB_COURSE_ID}`,
    description: 'Gemini spec → Google Stitch screens → AI Studio game → Antigravity tests → showcase.',
  },
  {
    id: 'hbcu-horizons', title: 'HBCU Horizons: Build a College Discovery App', durationMinutes: hbcuContent.minutes,
    // The renderer verifies hosted publication and readable lessons, including legacy seeded metadata.
    status: 'available',
    href: `/courses/${HBCU_COURSE_ID}`,
    description: 'Design and prototype a strengths-first HBCU discovery app with mentor Coach Nia in Gemini, Stitch, and AI Studio.',
  },
];

const course4Total = course4Stages.reduce((sum, stage) => sum + stage.durationMinutes, 0);

export const COURSE4_LESSONS: GuidedLessonConfig[] = course4Stages.map((stage, index) => ({
  version: 1,
  workshopId: 'google-ai-essentials-course-4',
  workshopTitle: COURSE4.title,
  totalMinutes: course4Total,
  context: productContext,
  stageOrder: course4Stages.map(({ id, title }) => ({ id, title })),
  stage,
  ...(index === course4Stages.length - 1 ? { bonusLabs: COURSE4_BONUS_LABS } : {}),
}));

export const COURSE4_TEMPLATE: GuidedCourseTemplate = {
  contentVersion: 2,
  id: COURSE4.id,
  moduleId: uuid('c4a1'),
  itemIds: course4Stages.map((_, i) => uuid(`c4${String(i + 1).padStart(2, '0')}`)),
  title: COURSE4.title,
  description: course4Manifest.course.description,
  category: 'ML/AI',
  level: 'Beginner',
  estimatedHours: Math.round((course4Total / 60) * 100) / 100,
  durationMinutes: course4Total,
  tags: ['AI', 'Google AI Essentials', 'Gemini', 'Google Stitch', 'AI Studio', 'Beginner'],
  moduleTitle: 'Build Your First AI Product',
  moduleDescription: 'Seven required lessons from problem to showcase. Bonus labs are optional.',
  published: false,
  lessons: COURSE4_LESSONS,
};

/* ------------------------- HBCU Horizons lab ------------------------- */

const HBCU_IMAGES: Record<string, { url: string }> = {
  'image.webp': hbcuConceptBoard, 'image(1).webp': hbcuDiscoverProfile, 'image(2).webp': hbcuCoachNia,
};
const HBCU_STAGE_IMAGE: Record<string, string> = {
  mission: 'image.webp', brand: 'image.webp', experience: 'image(1).webp', screens: 'image(1).webp', prototype: 'image(2).webp', trust: 'image(2).webp',
};
const HBCU_TOOL_URLS: Record<string, [string, string]> = {
  Gemini: ['Gemini', 'https://gemini.google.com/'], Stitch: ['Google Stitch', 'https://stitch.withgoogle.com/'],
  'AI Studio': ['Google AI Studio', 'https://aistudio.google.com/apps'],
};

const hbcuContext: GuidedContextConfig = {
  label: 'Your app (optional)',
  helpText: 'Optional notes that are added to each prompt. They stay on this device.',
  fields: [
    { id: 'appName', label: 'App name', placeholder: 'HBCU Horizons' },
    { id: 'student', label: 'Student you are designing for', multiline: true, placeholder: 'For example, a junior who loves robotics, wants a close-knit campus near family, and worries about cost.' },
  ],
};
const HBCU_NOTES = '\n\nMy app name: {{appName}}\nStudent I am designing for: {{student}}';

const hbcuStages: GuidedStage[] = hbcuContent.stages.map((stage) => {
  const [tool, toolUrl] = HBCU_TOOL_URLS[stage.tool] ?? ['Your portfolio', '/portfolio-explorer'];
  const shot = hbcuContent.screenshots.find((entry) => entry.file === HBCU_STAGE_IMAGE[stage.id])!;
  return {
    id: stage.id,
    title: stage.title,
    durationMinutes: stage.minutes,
    tool,
    toolUrl,
    icon: ICON_MAP[stage.icon] ?? 'Lightbulb',
    objective: stage.objective,
    instructions: [stage.instructions],
    promptSummary: firstSentence(stage.prompt),
    promptTemplate: `${stage.prompt}${HBCU_NOTES}`,
    expectedOutput: stage.deliverable,
    checkpointLabel: stage.checkpoint,
    evidenceLabel: stage.id === 'trust' ? 'Reflection — only what you actually tested counts.' : 'Design or build output in an external Google tool.',
    contentStatus: 'imported',
    fields: stage.id === 'trust' ? [projectUrlField, reflectionField] : undefined,
    illustration: {
      title: shot.title,
      alt: shot.caption,
      annotation: hbcuContent.safety_note,
      steps: [],
      imageUrl: HBCU_IMAGES[shot.file].url,
      sourceLabel: 'Original class screenshot supplied with the HBCU Horizons package',
    },
  };
});

export const HBCU_LAB_TEMPLATE: GuidedCourseTemplate = {
  contentVersion: 2,
  id: HBCU_COURSE_ID,
  moduleId: uuid('b2a1'),
  itemIds: hbcuStages.map((_, i) => uuid(`b2${String(i + 1).padStart(2, '0')}`)),
  title: 'HBCU Horizons: Build a College Discovery App',
  description: 'Optional 80-minute lab: design and prototype a strengths-first HBCU discovery app with mentor Coach Nia in Gemini, Google Stitch, and Google AI Studio.',
  category: 'ML/AI',
  level: 'Beginner',
  estimatedHours: 1.33,
  durationMinutes: hbcuContent.minutes,
  tags: ['AI', 'Google AI Essentials', 'Bonus Lab', 'HBCU', 'Product Design'],
  moduleTitle: 'HBCU Horizons Lab',
  moduleDescription: 'Six guided stages from mission to showcase.',
  published: false,
  lessons: hbcuStages.map((stage) => ({
    version: 1, workshopId: 'hbcu-horizons-lab', workshopTitle: 'HBCU Horizons: Build a College Discovery App', totalMinutes: hbcuContent.minutes,
    optional: true, context: hbcuContext, stageOrder: hbcuStages.map(({ id, title }) => ({ id, title })), stage,
  })),
};

/** Authored packages imported into ./imported; both courses still need admin review before publishing. */
export const IMPORTED_PACKAGES = [
  { package: 'Insights_Collective_Course4_Interactive_Pilot_Revised.zip', files: ['course4_manifest.json', 'source_traceability.csv', '6 slide images'], target: COURSE4_TEMPLATE.id },
  { package: 'HBCU_Horizons_Full_Lessons_and_Prompt_Cards.zip', files: ['lab_content.json', '3 original screenshots', 'instructor_full_lessons.md', 'student_prompt_cards.md'], target: HBCU_LAB_TEMPLATE.id },
] as const;
