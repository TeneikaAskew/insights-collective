// ABOUTME: Student-safe website design resources for the Prompt Engineering course.
// ABOUTME: Adds an optional practice guide without changing source-slide claims or completion requirements.

import type { GuidedStage } from '@/components/course/learn/guided/guidedLesson';

export const WEBSITE_RESOURCE_GUIDE_TITLE = 'Optional website design and build resource guide';

export const WEBSITE_DESIGN_RESOURCES = [
  {
    name: 'InstaLanding.ai', url: 'https://instalanding.ai/',
    description: 'A library of single-file HTML landing pages, design systems and motion examples. Use it to study page structure and give Gemini a concrete design reference, then adapt the layout and copy to your own audience. It is a reference library, not proof that your website has been built or published.',
  },
  {
    name: 'HeroUI Pro', url: 'https://heroui.pro',
    description: 'Premium React components and ready-to-use page templates. Use it to study consistent layouts and shorten interface assembly when your project supports its requirements. Check the current license and paid access before using its code; you do not need to buy it to complete this optional exercise.',
  },
  {
    name: 'styled-components', url: 'https://styled-components.com/',
    description: 'A React styling library that lets you write CSS attached to individual components. It helps you understand reusable styles, themes and styles that change with inputs. Treat it as an alternative styling approach, not something you must add alongside Tailwind; ask AI Studio to preserve the styling system your project already uses.',
  },
  {
    name: 'Magic UI', url: 'https://magicui.design/',
    description: 'A collection of interactive and animated interface components. Use it for a purposeful finishing touch, such as a progress display or a gentle content reveal. Ask AI Studio to check the component dependencies, mobile behavior, keyboard access and reduced-motion support instead of adding animation everywhere.',
  },
  {
    name: 'shadcn.io', url: 'https://www.shadcn.io/',
    description: 'A separate component and example resource, distinct from the official shadcn/ui documentation. Use it to discover interface patterns and compare possible implementations. Check the component framework, dependencies and license before copying; its offerings and access requirements can change.',
  },
  {
    name: 'Rebass', url: 'https://github.com/rebassjs/rebass',
    description: 'React layout and interface primitives built with Styled System. Use its examples to learn how shared spacing, color and typography scales create consistent interfaces. Before choosing it for a project, check repository activity and compatibility with your React version; it is an optional comparison, not a required dependency.',
  },
  {
    name: 'shadcn/ui', url: 'https://ui.shadcn.com/',
    description: 'Open component code that you can bring into your project and customize. Use it for familiar building blocks such as buttons, forms, dialogs and navigation, then adapt them to one consistent visual style. Accessible foundations help, but you must still test labels, contrast and keyboard behavior in your finished website.',
  },
  {
    name: '21st.dev Magic Chat / Canvas', url: 'https://21st.dev/magic-chat',
    description: 'The supplied Magic Chat link now opens 21st Canvas, where a connected coding agent creates interface directions for you to compare and comment on. Use it to make design feedback specific before implementing a chosen direction. Setup or an account may be needed; a canvas design is not evidence that the website runs correctly.',
  },
] as const;

export const WEBSITE_DESIGN_PRACTICE = 'Optional practice: In Gemini, write a website brief naming your audience, page goal, sections and one primary action. Choose one design reference above. Then ask Google AI Studio: "Build a responsive website for [AUDIENCE] to [GOAL]. Include [SECTIONS] and [PRIMARY ACTION]. Use [REFERENCE URL] only as a design reference and preserve this project’s existing framework and styling approach. Do not invent testimonials, metrics or working integrations. Explain dependencies and any simulated features. Provide checks for mobile layout, keyboard navigation, links and forms." Review the code and run the website. Record what you actually tested and what remains unfinished; opening a tool or generating a design does not complete a build.';

export function withWebsiteDesignResources(stage: GuidedStage): GuidedStage {
  if (stage.id !== 'gae-c2-l04' || stage.instructions.includes(WEBSITE_RESOURCE_GUIDE_TITLE)) return stage;
  const start = stage.instructions.length + 1;
  return {
    ...stage,
    instructions: [
      ...stage.instructions,
      WEBSITE_RESOURCE_GUIDE_TITLE,
      ...WEBSITE_DESIGN_RESOURCES.map((resource) => `${resource.name}: ${resource.description}`),
      WEBSITE_DESIGN_PRACTICE,
      'Choose resources by purpose: page references first (InstaLanding), core interface components next (shadcn/ui or HeroUI Pro), then optional discovery and polish (shadcn.io, Magic UI or 21st). styled-components and Rebass are alternative architecture examples. Do not install all eight, copy incompatible code, or pay for a tool just to complete this guide. This optional guide is additional course material, not part of the original source slides, and does not change the lesson checkpoint or estimated course time.',
    ],
    citations: [
      ...(stage.citations ?? []),
      ...WEBSITE_DESIGN_RESOURCES.map((resource, index) => ({
        instructionIndex: start + index, label: `Explore ${resource.name}`, url: resource.url,
      })),
    ],
  };
}
