// ABOUTME: Google AI Essentials pathway: five courses mapped to the 110-slide source deck, plus two optional labs.
// ABOUTME: Course 4 and the HBCU Horizons lab are guided-lesson scaffolds awaiting the authored content packages.

import type {
  GuidedBonusLab,
  GuidedContextConfig,
  GuidedIconName,
  GuidedLessonConfig,
  GuidedStage,
  GuidedTextField,
} from '@/components/course/learn/guided/guidedLesson';
import { AI_GAME_LAB_COURSE_ID } from './aiGameLab';
import type { GuidedCourseTemplate } from './guidedCourseSeed';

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
  /** Draft outline headings. Final lessons come from the authored package, not from this file. */
  outline: string[];
  published: false;
}

export const GOOGLE_AI_ESSENTIALS_PATHWAY = {
  id: 'google-ai-essentials',
  title: 'Google AI Essentials',
  courses: [
    {
      order: 1, id: uuid('c1'), title: 'Understanding AI & Machine Learning', slides: [1, 31], status: 'outline', published: false,
      outline: ['What AI and machine learning are', 'How models learn from data', 'Where AI shows up in everyday tools'],
    },
    {
      order: 2, id: uuid('c2'), title: 'Prompt Engineering with Gemini & AI Studio', slides: [32, 59], status: 'outline', published: false,
      outline: ['Anatomy of a clear prompt', 'Iterating on prompts in Gemini', 'Testing prompts in Google AI Studio'],
    },
    {
      order: 3, id: uuid('c3'), title: 'Responsible AI: Bias, Trust & Human Judgment', slides: [60, 66], status: 'outline', published: false,
      outline: ['Where bias enters AI systems', 'Checking outputs before trusting them', 'Keeping a human in the loop'],
    },
    {
      order: 4, id: uuid('c4'), title: 'Build Your First AI Product', slides: [67, 94], status: 'curriculum-scaffold', published: false,
      outline: [
        'Find a Problem Worth Solving', 'Turn Your Idea into a Product Concept', 'Define Features and Inputs',
        'Design the Experience in Google Stitch', 'Build a Working Prototype', 'Test, Improve, and Consider Harm', 'Showcase Your Product',
      ],
    },
    {
      order: 5, id: uuid('c5'), title: 'AI, Automation & Intelligent Workflows', slides: [95, 110], status: 'outline', published: false,
      outline: ['Spotting repetitive work worth automating', 'Designing an AI-assisted workflow', 'Measuring whether automation helps'],
    },
  ] as PathwayCourse[],
};

/* ---------------------------- Course 4 ---------------------------- */

const COURSE4 = GOOGLE_AI_ESSENTIALS_PATHWAY.courses[3];

const productContext: GuidedContextConfig = {
  label: 'Your product',
  helpText: 'These answers personalize every prompt in this course. They stay on this device.',
  fields: [
    { id: 'productName', label: 'Product name', placeholder: 'For example, Shift Swap Helper' },
    { id: 'audience', label: 'Who is it for?', placeholder: 'For example, part-time students who juggle classes and retail shifts' },
    {
      id: 'problem', label: 'Describe the problem/experience', multiline: true,
      placeholder: 'For example, students miss shifts because swapping with a coworker means long group-chat threads. They need a quick, fair way to offer and accept swaps.',
    },
  ],
};

export const COURSE4_BONUS_LABS: GuidedBonusLab[] = [
  {
    id: 'ai-game-lab', title: 'Build Your First AI Game', durationMinutes: 45, status: 'available',
    href: `/courses/${AI_GAME_LAB_COURSE_ID}`,
    description: 'Gemini spec → Google Stitch screens → AI Studio game → Antigravity tests → showcase.',
  },
  {
    id: 'hbcu-horizons', title: 'HBCU Horizons: Build a College Discovery App', durationMinutes: 80, status: 'pending-import',
    href: `/courses/${uuid('b2')}`,
    description: 'A strengths-first college discovery app for Black high-school students, with mentor Coach Nia.',
  },
];

const reflectionField: GuidedTextField = {
  id: 'reflection', label: 'Your product reflection', required: true, minLength: 20, multiline: true,
  placeholder: 'What did you build, what did testing show, what harm did you consider, and what would you change next?',
  helpText: 'Write at least 20 characters. Describe only what you actually built and checked.',
};

type StageInput = Omit<GuidedStage, 'contentStatus' | 'illustration' | 'evidenceLabel'> & {
  evidenceLabel?: string;
  illustrationAlt: string;
};

function scaffoldStage(input: StageInput, slides: number[]): GuidedStage {
  const { illustrationAlt, ...stage } = input;
  return {
    evidenceLabel: 'Draft scaffold — final wording comes from the authored package.',
    ...stage,
    contentStatus: 'pending-import',
    sources: [{ deck: SOURCE_DECK, slides }],
    illustration: {
      title: `${stage.tool} reference`,
      alt: illustrationAlt,
      annotation: 'An authentic screenshot will appear here once the content package is imported.',
      steps: [],
      assetStatus: 'pending-import',
    },
  };
}

const COURSE4_SLIDES = range(67, 94);

const course4Stages: GuidedStage[] = [
  scaffoldStage({
    id: 'find-problem', title: 'Find a Problem Worth Solving', durationMinutes: 10, tool: 'Gemini', toolUrl: 'https://gemini.google.com/', icon: 'Search',
    objective: 'Pick one specific, real problem that a small AI product could help with.',
    instructions: ['Fill in the three product fields above.', 'Ask Gemini to pressure-test the problem.', 'Keep the version of the problem you can explain in one sentence.'],
    promptSummary: 'Ask Gemini whether the problem for {{audience}} is specific, real, and small enough.',
    promptTemplate: 'I want to build "{{productName}}" for {{audience}}.\n\nProblem: {{problem}}\n\nAsk me three questions that test whether this problem is real and specific. Then rewrite it as one clear problem statement and list two risks of solving the wrong problem.',
    expectedOutput: 'A one-sentence problem statement for a named audience.',
    checkpointLabel: 'I wrote a one-sentence problem statement and checked it describes a real need.',
    illustrationAlt: 'Gemini chat refining a problem statement.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'product-concept', title: 'Turn Your Idea into a Product Concept', durationMinutes: 10, tool: 'Gemini', toolUrl: 'https://gemini.google.com/', icon: 'Lightbulb',
    objective: 'Describe what the product does, for whom, and why AI helps.',
    instructions: ['Paste the prompt into Gemini.', 'Compare the concept against your problem statement.', 'Save the concept summary.'],
    promptSummary: 'Turn {{productName}} into a one-paragraph product concept.',
    promptTemplate: 'Write a short product concept for "{{productName}}" for {{audience}}.\n\nProblem: {{problem}}\n\nInclude: the core job it does, why AI is useful here (or say if it is not), what it will not do, and one sentence a user would say after using it.',
    expectedOutput: 'A saved one-paragraph product concept including limits.',
    checkpointLabel: 'I saved a product concept that states what the product will and will not do.',
    illustrationAlt: 'Gemini response showing a product concept summary.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'features-inputs', title: 'Define Features and Inputs', durationMinutes: 10, tool: 'Gemini', toolUrl: 'https://gemini.google.com/', icon: 'ListChecks',
    objective: 'List the few features and user inputs the first version needs.',
    instructions: ['Ask Gemini for a minimal feature list.', 'Cut anything not needed for the first version.', 'Note every input the user provides.'],
    promptSummary: 'List the minimum features and inputs for {{productName}}.',
    promptTemplate: 'For "{{productName}}" ({{audience}}; problem: {{problem}}), list at most five features for a first version, the inputs each feature needs from the user, and what data should never be collected. Mark each feature Must or Later.',
    expectedOutput: 'A short Must/Later feature list with the inputs each needs.',
    checkpointLabel: 'I have a feature list with inputs, and I removed at least one feature for later.',
    illustrationAlt: 'Feature and input list drafted in Gemini.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'design-stitch', title: 'Design the Experience in Google Stitch', durationMinutes: 12, tool: 'Google Stitch', toolUrl: 'https://stitch.withgoogle.com/', icon: 'Palette',
    objective: 'Create the main screens as a design prototype.',
    instructions: ['Open Stitch and start a web project.', 'Paste the prompt with your feature list.', 'Review the screens on a narrow layout.'],
    promptSummary: 'Design the main screens for {{productName}}.',
    promptTemplate: 'Design a responsive web app called "{{productName}}" for {{audience}}. It solves: {{problem}}\n\nCreate a start screen, the main task screen, and a result screen. Use readable labels, large touch targets, and visible focus states. This is a design prototype, not working code.',
    expectedOutput: 'Connected design screens you can use as a reference.',
    checkpointLabel: 'I have design screens for the main flow and checked them on a narrow screen.',
    evidenceLabel: 'Design prototype — a visual reference, not working code.',
    fallback: { title: 'If Stitch cannot export to AI Studio', instructions: ['Keep Stitch as your design reference.', 'In AI Studio, describe the screens in the build prompt instead.', 'Do not claim an export happened unless you saw it succeed.'] },
    illustrationAlt: 'Google Stitch canvas with three product screens.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'build-prototype', title: 'Build a Working Prototype', durationMinutes: 15, tool: 'Google AI Studio', toolUrl: 'https://aistudio.google.com/', icon: 'Wrench',
    objective: 'Generate a prototype that runs and lets you complete the main task.',
    instructions: ['Open AI Studio Build mode.', 'Paste the prompt plus your feature list.', 'Run the preview and complete the main task yourself.'],
    promptSummary: 'Build a runnable prototype of {{productName}}.',
    promptTemplate: 'Build a working web prototype of "{{productName}}" for {{audience}}. Problem: {{problem}}\n\nImplement only the Must features. No sign-in or backend. Use accessible controls and clear error messages. After building, list which features work and which do not. Do not claim tests have run.',
    expectedOutput: 'A running preview where you can complete the main task.',
    checkpointLabel: 'I ran the preview and completed the main task myself.',
    evidenceLabel: 'Working code — you tried it, but it has not been tested with users yet.',
    illustrationAlt: 'AI Studio Build mode showing a running app preview.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'test-harm', title: 'Test, Improve, and Consider Harm', durationMinutes: 12, tool: 'Google AI Studio', toolUrl: 'https://aistudio.google.com/', icon: 'ShieldCheck',
    objective: 'Try the prototype with realistic cases, fix one problem, and name possible harms.',
    instructions: ['Try three realistic inputs, including one unusual case.', 'Ask AI Studio to fix one problem you saw.', 'Write down who could be harmed and how you would reduce it.'],
    promptSummary: 'Review {{productName}} for failures and possible harm.',
    promptTemplate: 'Review my prototype "{{productName}}" for {{audience}}.\n\nList five test cases including edge cases, three ways it could give wrong or unfair results, privacy risks in its inputs, and one change that reduces harm. I will tell you which tests I actually ran and what happened.',
    expectedOutput: 'Notes on tests you ran, one fix, and at least one harm with a mitigation.',
    checkpointLabel: 'I ran real test cases, made one improvement, and recorded a possible harm with a mitigation.',
    illustrationAlt: 'Test notes beside the prototype preview.',
  }, COURSE4_SLIDES),
  scaffoldStage({
    id: 'showcase-product', title: 'Showcase Your Product', durationMinutes: 11, tool: 'Your portfolio', toolUrl: '/portfolio-explorer', icon: 'Award',
    objective: 'Share an honest summary of what you built, tested, and learned.',
    instructions: ['Add a link only if you created one.', 'Draft your case study with the prompt.', 'Write your reflection below and save the checkpoint.'],
    promptSummary: 'Draft an honest case study for {{productName}}.',
    promptTemplate: 'Draft a short, honest case study for "{{productName}}", built for {{audience}} to solve: {{problem}}\n\nCover the problem, concept, features, design, what I tested and what happened, the harm I considered, one limitation, and my next step. Use only the evidence I provide.',
    expectedOutput: 'A short case study and reflection based on real evidence.',
    checkpointLabel: 'I finished an honest reflection without claiming steps I did not complete.',
    evidenceLabel: 'Reflection — your own account of what exists and what you checked.',
    fields: [
      { id: 'projectUrl', label: 'Project link (optional)', placeholder: 'Leave blank for a local project', inputType: 'url', helpText: 'Use only a link you created.' },
      reflectionField,
    ],
    illustrationAlt: 'Portfolio case study layout.',
  }, COURSE4_SLIDES),
];

const course4Shared = {
  version: 1 as const,
  workshopId: 'google-ai-essentials-course-4',
  workshopTitle: COURSE4.title,
  totalMinutes: 80,
  context: productContext,
};

export const COURSE4_LESSONS: GuidedLessonConfig[] = course4Stages.map((stage, index) => ({
  ...course4Shared,
  stage,
  ...(index === course4Stages.length - 1 ? { bonusLabs: COURSE4_BONUS_LABS } : {}),
}));

export const COURSE4_TEMPLATE: GuidedCourseTemplate = {
  contentVersion: 1,
  id: COURSE4.id,
  moduleId: uuid('c4a1'),
  itemIds: course4Stages.map((_, i) => uuid(`c4${String(i + 1).padStart(2, '0')}`)),
  title: COURSE4.title,
  description: 'Course 4 of Google AI Essentials: take one real problem from idea to a tested, honestly showcased AI prototype using Gemini, Google Stitch, and Google AI Studio.',
  category: 'ML/AI',
  level: 'Beginner',
  estimatedHours: 1.33,
  durationMinutes: 80,
  tags: ['AI', 'Google AI Essentials', 'Gemini', 'Google Stitch', 'AI Studio', 'Beginner'],
  moduleTitle: 'Build Your First AI Product',
  moduleDescription: 'Seven required lessons from problem to showcase. Bonus labs are optional.',
  published: false,
  lessons: COURSE4_LESSONS,
};

/* ------------------------- HBCU Horizons lab ------------------------- */

const HBCU_VISION = '"You belong somewhere great." "Your potential is bigger than one acceptance letter."';
const HBCU_GUARDRAILS = 'Guardrails: lead with the student\'s strengths; explain why each HBCU fits; never show admissions odds, tuition, or scholarship amounts that are not verified from an official school source; collect no more student data than needed and never share it; Coach Nia encourages and points to real counselors, she never decides for the student.';

const hbcuContext: GuidedContextConfig = {
  label: 'Your app',
  helpText: 'Personalize the prompts. These stay on this device.',
  fields: [
    { id: 'appName', label: 'App name', placeholder: 'HBCU Horizons' },
    { id: 'student', label: 'Student you are designing for', multiline: true, placeholder: 'For example, a junior who loves robotics, wants a close-knit campus near family, and worries about cost.' },
  ],
};

function hbcuStage(id: string, title: string, minutes: number, tool: string, toolUrl: string, icon: GuidedIconName, objective: string, task: string, fields?: GuidedTextField[]): GuidedStage {
  return {
    id, title, durationMinutes: minutes, tool, toolUrl, icon, objective,
    instructions: ['Fill in the app fields above.', `Open ${tool} and paste the prompt.`, 'Check the result against the guardrails before moving on.'],
    promptSummary: `${task} for {{appName}}.`,
    promptTemplate: `App: "{{appName}}", a strengths-first HBCU discovery app for Black high-school students, with mentor Coach Nia.\nVision: ${HBCU_VISION}\nStudent: {{student}}\n\nTask: ${task}. Cover financial, career, and campus-life criteria and school comparison where relevant.\n\n${HBCU_GUARDRAILS}`,
    expectedOutput: `${objective} — checked against the guardrails.`,
    checkpointLabel: 'I produced this stage\'s output and checked it shows no unverified odds, tuition, or scholarship figures.',
    evidenceLabel: 'Draft scaffold — final wording comes from the authored lab package.',
    contentStatus: 'pending-import',
    fields,
    illustration: {
      title: `${tool} reference`,
      alt: `Original HBCU Horizons visual for: ${title}.`,
      annotation: 'Original lab artwork will appear here once lab_content.json and its images are imported. No copyrighted school imagery is used.',
      steps: [],
      assetStatus: 'pending-import',
    },
  };
}

const hbcuStages: GuidedStage[] = [
  hbcuStage('mission', 'Start with the mission', 10, 'Gemini', 'https://gemini.google.com/', 'Heart', 'A mission statement built on the vision', 'Write a mission statement and three design principles'),
  hbcuStage('student-journey', 'Map the student journey', 12, 'Gemini', 'https://gemini.google.com/', 'Map', 'A student journey from first visit to shortlist', 'Map the student journey, including where Coach Nia helps'),
  hbcuStage('design-system', 'Create the cultural design system', 12, 'Google Stitch', 'https://stitch.withgoogle.com/', 'Palette', 'An original color, type, and illustration direction', 'Create an original, culturally grounded design system without copying school logos or photos'),
  hbcuStage('matching-mentor', 'Refine the matching and mentor screens', 12, 'Google Stitch', 'https://stitch.withgoogle.com/', 'Users', 'Matching, comparison, and Coach Nia screens', 'Design the school-matching, school-comparison, and Coach Nia mentor screens with explained fits'),
  hbcuStage('connected-prototype', 'Build a connected prototype', 20, 'Google AI Studio', 'https://aistudio.google.com/', 'Wrench', 'A running prototype connecting the screens', 'Build a working prototype that connects onboarding, matching, comparison, and Coach Nia, using clearly labeled sample data'),
  hbcuStage('test-showcase', 'Test, reflect, and showcase', 14, 'Your portfolio', '/portfolio-explorer', 'Award', 'An honest test summary and reflection', 'Draft a test checklist and an honest showcase summary', [reflectionField]),
];

export const HBCU_LAB_TEMPLATE: GuidedCourseTemplate = {
  contentVersion: 1,
  id: uuid('b2'),
  moduleId: uuid('b2a1'),
  itemIds: hbcuStages.map((_, i) => uuid(`b2${String(i + 1).padStart(2, '0')}`)),
  title: 'HBCU Horizons: Build a College Discovery App',
  description: 'Optional 80-minute lab: design and prototype a strengths-first HBCU discovery app with mentor Coach Nia, built on student privacy and verified information.',
  category: 'ML/AI',
  level: 'Beginner',
  estimatedHours: 1.33,
  durationMinutes: 80,
  tags: ['AI', 'Google AI Essentials', 'Bonus Lab', 'HBCU', 'Product Design'],
  moduleTitle: 'HBCU Horizons Lab',
  moduleDescription: 'Six guided stages from mission to showcase.',
  published: false,
  lessons: hbcuStages.map((stage) => ({ version: 1, workshopId: 'hbcu-horizons-lab', workshopTitle: 'HBCU Horizons: Build a College Discovery App', totalMinutes: 80, context: hbcuContext, stage })),
};

/** Packages that must be attached before Course 4 and the HBCU lab can leave scaffold status. */
export const PENDING_IMPORTS = [
  { package: 'Insights_Collective_Course4_Interactive_Pilot_Revised.zip', files: ['course4_manifest.json', 'slide images', 'source_traceability.csv'], target: COURSE4_TEMPLATE.id },
  { package: 'HBCU_Horizons_Full_Lessons_and_Prompt_Cards.zip', files: ['lab_content.json', 'three original screenshots', 'instructor_full_lessons.md', 'student_prompt_cards.md'], target: HBCU_LAB_TEMPLATE.id },
] as const;
