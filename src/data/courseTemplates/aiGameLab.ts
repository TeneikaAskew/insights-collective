// ABOUTME: Approved AI Game Lab course content expressed as reusable guided-lesson data.
// ABOUTME: The seed generator turns this same source into published LMS rows; the player reads those rows.

import type { GuidedLessonConfig, GuidedStage } from '@/components/course/learn/guided/guidedLesson';

export const AI_GAME_LAB_COURSE_ID = 'a17e0000-0000-4000-8000-000000000045';
export const AI_GAME_LAB_MODULE_ID = 'a17e0000-0000-4000-8000-000000000001';

const shared = {
  version: 1 as const,
  workshopId: 'ai-game-lab-gemini-to-antigravity',
  workshopTitle: 'Build Your First AI Game — Gemini to Antigravity',
  totalMinutes: 45,
  activity: {
    label: 'Choose the game you want to make',
    helpText: 'Your choice personalizes every prompt. You can change it before you start building.',
    options: [
      {
        id: 'memory-match',
        name: 'Memory Match',
        description: 'A card-matching game where players flip two cards at a time, find every pair, and see their move count and elapsed time.',
        icon: 'Grid3X3' as const,
      },
      {
        id: 'tic-tac-toe',
        name: 'Tic-Tac-Toe',
        description: 'A two-player grid game with alternating X and O turns, win and draw detection, a clear current-player indicator, and a reset action.',
        icon: 'Brain' as const,
      },
      {
        id: 'trivia-quest',
        name: 'Trivia Quest',
        description: 'A short multiple-choice quiz game with five beginner-friendly questions, answer feedback, a running score, and a final results screen.',
        icon: 'ListChecks' as const,
      },
      {
        id: 'reaction-rush',
        name: 'Reaction Rush',
        description: 'A reaction-time game where players wait for a clear visual signal, select as quickly as they can, and receive their time plus best result without accidental early-click exploits.',
        icon: 'Timer' as const,
      },
      {
        id: 'custom',
        name: 'Custom Game',
        description: 'Your own simple game idea, shaped into a realistic one-screen browser project.',
        icon: 'Plus' as const,
      },
    ],
    custom: {
      optionId: 'custom',
      nameLabel: 'Your game name',
      namePlaceholder: 'For example, Shape Sort Sprint',
      descriptionLabel: 'What does the player do?',
      descriptionPlaceholder: 'For example, players drag colorful shapes into matching bins before the 60-second timer ends. Include the goal, controls, scoring, and how the game ends.',
    },
  },
};

const stages: GuidedStage[] = [
  {
    id: 'imagine',
    title: 'Imagine — turn your idea into GAME_SPEC.md',
    durationMinutes: 7,
    tool: 'Gemini',
    toolUrl: 'https://gemini.google.com/',
    icon: 'Lightbulb',
    objective: 'Write a small, testable game specification that another tool can use without guessing the rules.',
    instructions: [
      'Open Gemini and start a new chat. Keep this workshop open so you can return to it.',
      'Paste your personalized prompt. Replace the bracketed note with any extra constraints you care about.',
      'Review the answer and save it as GAME_SPEC.md. Ask Gemini to simplify anything that needs a backend, accounts, or a large asset library.',
    ],
    promptTemplate: `Act as a senior game designer helping a complete beginner. Create GAME_SPEC.md for "{{gameName}}".

Game concept: {{gameDescription}}

Keep the scope to a polished, one-screen browser game that can be built in 15 minutes with React and TypeScript, with no backend or sign-in. Include:
1. Player goal and a one-sentence gameplay loop.
2. Welcome, Game, and Results screens.
3. Exact rules, controls, scoring or outcome, restart behavior, and edge cases.
4. Component state and a small component outline.
5. Responsive and keyboard accessibility requirements.
6. Eight concrete acceptance criteria that can be checked in a browser.

My additional constraint: [add one, or write "none"].
Return a complete Markdown document named GAME_SPEC.md. Do not write implementation code yet.`,
    expectedOutput: 'A saved GAME_SPEC.md with clear screens, rules, state, accessibility needs, and eight browser-checkable acceptance criteria.',
    checkpointLabel: 'I saved GAME_SPEC.md and checked that it describes my selected game and all three screens.',
    evidenceLabel: 'Planning document — not design screens or working code yet.',
    illustration: {
      title: 'From idea to a buildable brief',
      alt: 'Illustrated walkthrough of a game idea becoming a GAME_SPEC document with sections for screens, rules, state, and acceptance criteria.',
      annotation: 'Look for specific rules and testable criteria, not a long or ambitious document.',
      steps: ['Choose one small game idea', 'Generate GAME_SPEC.md in Gemini', 'Save and review the Markdown file'],
    },
  },
  {
    id: 'design',
    title: 'Design — prototype three screens in Stitch',
    durationMinutes: 8,
    tool: 'Google Stitch',
    toolUrl: 'https://stitch.withgoogle.com/',
    icon: 'Palette',
    objective: 'Turn the specification into a visual prototype for Welcome, Game, and Results before writing application code.',
    instructions: [
      'Open Stitch and create a web project. Paste the prompt and the relevant parts of GAME_SPEC.md when Stitch asks for context.',
      'Create all three screens and connect their main actions: Start, the primary game interaction, and Play again.',
      'Check labels, contrast, mobile layout, and whether the Game screen has room for the real interaction.',
    ],
    promptTemplate: `Design a responsive, beginner-friendly web game prototype for "{{gameName}}".

Game concept and rules: {{gameDescription}}

Use my GAME_SPEC.md as the source of truth. Create three connected high-fidelity screens:
- Welcome: game title, one-line instructions, and a clear Start button.
- Game: the real play area, current status or score, concise instructions, and Restart.
- Results: final outcome, a short encouraging message, and Play again.

Use a playful but readable visual style, large touch targets, visible keyboard focus, and a mobile-first layout. Keep interactions simple enough to reproduce in React and TypeScript. Add brief annotations explaining the main action on each screen. This is a design prototype, not production code.`,
    expectedOutput: 'Welcome, Game, and Results screens with a visual style and prototype connections that you can use as a design reference.',
    checkpointLabel: 'I have all three design screens and reviewed their main actions on a narrow screen.',
    evidenceLabel: 'Design prototype — a visual reference, not working game code.',
    fallback: {
      title: 'If Stitch cannot export to AI Studio',
      instructions: [
        'Keep your Stitch project as the design reference; an export integration is optional, not a completion requirement.',
        'In AI Studio, start a new React web app and paste GAME_SPEC.md plus the design prompt. Describe the three screens and, only if your version supports it, attach the design manually.',
        'Continue with the Build stage. Do not claim that an import or export happened unless you actually saw it succeed.',
      ],
    },
    illustration: {
      title: 'Three screens, one player journey',
      alt: 'Illustrated walkthrough showing Welcome, Game, and Results frames connected by Start and Play again actions.',
      annotation: 'These frames are labeled UI walkthrough placeholders, not screenshots of the current Stitch interface.',
      steps: ['Welcome — explain and start', 'Game — play and restart', 'Results — understand and replay'],
    },
  },
  {
    id: 'build',
    title: 'Build — create the working game in AI Studio',
    durationMinutes: 15,
    tool: 'Google AI Studio',
    toolUrl: 'https://aistudio.google.com/',
    icon: 'Gamepad2',
    objective: 'Generate and inspect a functional React and TypeScript implementation that follows the specification and design.',
    instructions: [
      'Open AI Studio Build mode and create a web app. Use the Stitch export if it is genuinely available; otherwise use the fallback from Design.',
      'Paste the build prompt with GAME_SPEC.md. Ask for the complete project, then run its preview.',
      'Play through Welcome → Game → Results → Play again. Compare behavior with GAME_SPEC.md and ask AI Studio to fix any mismatch you actually observe.',
    ],
    promptTemplate: `Build a functional React and TypeScript browser game called "{{gameName}}" from my GAME_SPEC.md and Stitch design reference.

Game concept: {{gameDescription}}

Deliver a complete runnable project, including package.json, TypeScript configuration, and source files. Implement the Welcome, Game, and Results screens and the real game mechanics rather than static mockups. Use clear components and state, responsive styling, semantic controls, keyboard support, and accessible status announcements. Include a reliable Restart / Play again path and handle the edge cases in GAME_SPEC.md. Do not add a backend, sign-in, paid APIs, or unnecessary dependencies.

After generating the project, inspect it against the acceptance criteria. Explain any criterion that is not implemented. Do not claim that automated tests or browser checks have run; the next stage performs those checks.`,
    expectedOutput: 'A runnable React/TypeScript project whose preview lets you start, play, finish, and restart your selected game.',
    checkpointLabel: 'I ran the app preview and personally played through start, gameplay, results, and restart.',
    evidenceLabel: 'Working code — you tried the preview, but automated tests have not run yet.',
    illustration: {
      title: 'A real game loop, not a static mockup',
      alt: 'Illustrated walkthrough of a React project with a specification and design entering AI Studio and producing a playable game preview.',
      annotation: 'A generated file tree is not enough: use the preview and verify the complete game loop yourself.',
      steps: ['Provide spec and design context', 'Generate the React/TypeScript project', 'Play the preview and correct mismatches'],
    },
  },
  {
    id: 'test',
    title: 'Test — install and verify in Antigravity',
    durationMinutes: 10,
    tool: 'Google Antigravity',
    toolUrl: 'https://antigravity.google/download/',
    icon: 'Bug',
    objective: 'Move the project into a repository, execute its checks, and distinguish generated code from evidence that it works.',
    instructions: [
      'Export or download the AI Studio project into a local folder and open that folder in Antigravity. Initialize or use your own repository if you want version history.',
      'Ask Antigravity to inspect package.json before choosing commands, install dependencies, add focused tests if none exist, and run the real test and build commands.',
      'Have it open the app in a browser and check the acceptance criteria. Read the actual outputs; keep a short list of commands, results, and anything still broken.',
    ],
    promptTemplate: `Work in this repository for "{{gameName}}". Game behavior to verify: {{gameDescription}}

First inspect package.json and the existing project structure; do not invent scripts. Then:
1. Install the repository dependencies with its package manager.
2. Identify the existing automated test setup. If there are no meaningful tests, add a small focused suite for the core rules, win/scoring behavior, and restart behavior using a test runner compatible with the project.
3. Run the automated tests and production build. If a check fails, diagnose and fix the underlying issue, then rerun it.
4. Start the app and perform browser checks for Welcome → Game → Results → Play again, keyboard operation, and a narrow mobile viewport.
5. Report the exact commands executed, pass/fail results, browser checks actually performed, and remaining issues.

Never replace a failing assertion with a meaningless one or claim a command/browser check ran when it did not.`,
    expectedOutput: 'A local repository with dependency install results, executed automated tests, a production build result, and recorded browser checks.',
    checkpointLabel: 'I reviewed real test, build, and browser-check outputs and recorded any failures or unchecked items honestly.',
    evidenceLabel: 'Executed checks — only the commands and browser checks you actually saw count as verified.',
    illustration: {
      title: 'Evidence from your own repository',
      alt: 'Illustrated walkthrough showing repository files, an install command, automated test results, a build result, and a browser checklist.',
      annotation: 'Green-looking labels in this illustration are only placeholders; your actual terminal and browser output is the evidence.',
      steps: ['Install from the repository', 'Execute tests and build', 'Check the game in a browser and record results'],
    },
  },
  {
    id: 'showcase',
    title: 'Showcase — reflect and share honestly',
    durationMinutes: 5,
    tool: 'Your portfolio',
    toolUrl: '/portfolio-explorer',
    icon: 'Award',
    objective: 'Create a concise case study that shows what you made, what you verified, and what you would improve next.',
    instructions: [
      'Add a project link if you have one, then write your reflection. A local project is valid; do not invent a public URL.',
      'Use the prompt to draft an honest case study. Include real screenshots only if you captured them yourself.',
      'Save or share the result where you keep your work. Your reflection is stored on this device; only the checkpoint completion is saved to the LMS.',
    ],
    promptTemplate: `Draft an honest beginner portfolio case study for my game "{{gameName}}".

Game concept: {{gameDescription}}

Use only the details and verification evidence I provide. Structure it as:
- The player problem and game goal.
- My process across Gemini, Stitch, AI Studio, and Antigravity.
- The design choices I made and why.
- Exact test/build commands and browser checks I actually ran, with their outcomes.
- A link or clearly labeled note that the project is local only.
- One limitation and one specific next improvement.
- What I learned and what I would tell another first-time builder.

Do not call the game production-ready, fully tested, deployed, or accessible unless my evidence supports that exact claim. Keep the tone clear and reflective rather than exaggerated.`,
    expectedOutput: 'A short case study with your real project status, verification evidence, reflection, limitation, and next step.',
    checkpointLabel: 'I finished an honest reflection and saved or shared my showcase without claiming steps I did not complete.',
    evidenceLabel: 'Reflection — your own account of what exists and what you verified.',
    fields: [
      {
        id: 'projectUrl',
        label: 'Project or repository link (optional)',
        placeholder: 'https://github.com/you/your-game — leave blank for a local project',
        helpText: 'Use only a link you created. Leaving this blank does not block completion.',
        inputType: 'url',
      },
      {
        id: 'reflection',
        label: 'Your project reflection',
        placeholder: 'What did you build, which checks really passed, what is still unfinished, and what would you improve next?',
        helpText: 'Write at least 20 characters. Be specific about both evidence and limitations.',
        required: true,
        minLength: 20,
        multiline: true,
      },
    ],
    illustration: {
      title: 'Show the work and the evidence',
      alt: 'Illustrated walkthrough of a portfolio case study with project summary, tool process, verification notes, limitation, and next step.',
      annotation: 'An honest local project with a useful reflection is more valuable than an invented deployment or test claim.',
      steps: ['Summarize the game and process', 'List only checks you actually ran', 'Reflect on a limitation and next step'],
    },
  },
];

export const AI_GAME_LAB_STAGES = stages;

export const AI_GAME_LAB_LESSONS: GuidedLessonConfig[] = stages.map((stage) => ({
  ...shared,
  optional: true,
  stageOrder: stages.map(({ id, title }) => ({ id, title })),
  stage,
}));

export const AI_GAME_LAB_TEMPLATE = {
  id: AI_GAME_LAB_COURSE_ID,
  moduleId: AI_GAME_LAB_MODULE_ID,
  title: shared.workshopTitle,
  description: 'A 45-minute guided, beginner-friendly workshop: imagine a simple browser game in Gemini, design in Google Stitch, build in Google AI Studio, test in Antigravity, and share your results.',
  category: 'ML/AI',
  level: 'Beginner',
  estimatedHours: 0.75,
  tags: ['AI', 'Game Development', 'Gemini', 'React', 'TypeScript', 'Beginner'],
  moduleTitle: 'AI Game Lab — Gemini to Antigravity',
  lessons: AI_GAME_LAB_LESSONS,
} as const;
