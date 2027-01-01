// ABOUTME: Student-safe website design resources for the AI Product prototype lesson.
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
  {
    name: 'Trickle UI Kit', url: 'https://github.com/akaieuan/trickle-UI-kit',
    description: 'React text-animation components driven by CSS keyframes rather than an animation engine. Use a small text reveal to guide attention without unnecessary runtime dependencies. Some components still use client state; check the React and Tailwind requirements and reduced-motion behavior before copying.',
  },
  {
    name: 'Cursify', url: 'https://github.com/ui-layouts/cursify',
    description: 'Cursor-animation examples for React and Next.js. Use pointer effects as optional feedback in a creative prototype, not as the only way to discover or activate a control. Preserve keyboard focus, normal click behavior and a usable touch-device experience.',
  },
  {
    name: 'Motion Primitives', url: 'https://github.com/ibelick/motion-primitives',
    description: 'Open-source animated interface components built with Motion and Tailwind CSS. Use them to study clear transitions between interface states instead of inventing every interaction. The project describes itself as beta; check dependencies and test keyboard access and reduced motion in the component you choose.',
  },
  {
    name: 'Hyperiux Components', url: 'https://github.com/Hyperiux-Immersion-Labs/hyperiux-components',
    description: 'Animation and interaction effects for Next.js, installed as source code through a CLI. Use a selected effect to support a prototype’s visual direction after its core workflow works. Its documentation requires sign-in even for free installs and distinguishes free MPL-2.0 effects from paid Pro effects; check compatibility and license terms first.',
  },
  {
    name: 'UI Layouts', url: 'https://github.com/ui-layouts/uilayouts',
    description: 'An open-source collection of creative interface components, layouts and effects. Use its examples to turn a screen design into reusable sections and controls. Check each example’s Tailwind, Motion and other dependencies rather than importing an entire collection or assuming every effect fits your project.',
  },
  {
    name: 'UI Icons', url: 'https://github.com/ui-layouts/ui-icons',
    description: 'A searchable icon-art gallery with multiple visual styles and PNG or SVG downloads, plus a shadcn-compatible registry. Use it to choose consistent artwork for a prototype. Many SVG downloads embed raster PNG artwork rather than editable vector paths; inspect the format, credits and license, and label functional icons for accessibility.',
  },
  {
    name: 'Paper Shaders', url: 'https://github.com/paper-design/shaders',
    description: 'Customizable canvas shaders with vanilla JavaScript and React packages, also configurable visually in Paper. Use a texture or background to support the product’s identity without replacing readable content. The documentation advises pinning versions because early releases may break compatibility; test device performance and provide a static fallback.',
  },
  {
    name: 'Canvas UI', url: 'https://github.com/DavidHDev/canvas-ui',
    description: 'Creative canvas effects and scenes for multiple frameworks, using WebGL or WebGPU and, for some effects, live HTML capture. Use it for optional visual experimentation after the real HTML workflow works. Browser support varies, so test fallbacks, interaction, legibility and performance. Its MIT plus Commons Clause terms need review before commercial reuse.',
  },
  {
    name: 'Better Design', url: 'https://github.com/marvkr/better-design',
    description: 'An MCP service, agent skill and shadcn-compatible design-system registry offering tokens, UI/UX guidance, icons and review rules to compatible coding agents. Use it to give an agent consistent constraints rather than a vague request to make a screen attractive. Setup and a key may be needed; do not assume ordinary Gemini or AI Studio chat can connect to MCP, or that generated code is automatically accessible.',
  },
  {
    name: 'Design Taste', url: 'https://github.com/madebymustafa/design-taste',
    description: 'A collection of agent skills covering visual genres, typography, color, motion and accessibility. Study one direction and translate its relevant rules into a precise prototype brief. These are instructions for compatible coding agents, not a React component library or a guarantee of quality; review them rather than loading conflicting style packs together.',
  },
  {
    name: 'Design Systems Repo', url: 'https://designsystemsrepo.com/design-systems/',
    description: 'A curated directory of design systems, style guides and pattern libraries. Use it to find a credible reference for consistent spacing, typography, controls and navigation. Follow through to the original system’s documentation and license; the directory is inspiration, not a single installable library or permission to copy a brand.',
  },
  {
    name: 'Superdesign', url: 'https://github.com/superdesigndev/superdesign',
    description: 'The supplied repository preserves the original AI design-agent IDE extension and explicitly says it is no longer actively maintained. Its README points to the current Superdesign web app and a separate agent skill. Use it to understand prompt-driven design exploration, but check the current product’s setup and access before relying on it; a generated mockup is not a working prototype.',
  },
] as const;

export const WEBSITE_DESIGN_PRACTICE = 'Optional practice: Start with your product concept and the screens designed in Google Stitch. Choose one core interface reference and, only if useful, one motion or visual effect. Ask Google AI Studio: "Turn my product concept and screen design into a working browser prototype for [AUDIENCE]. Implement [INPUT] → [ACTION] → [RESULT], including validation, empty and error states, clear feedback and reset. Use [REFERENCE URL] as a reference while preserving my existing framework and styling system. Explain dependencies and license or account requirements before adding anything. Do not invent testimonials, metrics or working integrations; label simulated behavior. Include checks for mobile layout, keyboard navigation, reduced motion, links, forms and the input-to-output workflow." Run the prototype and record the exact interaction tested, its result and anything still simulated. Opening a tool, generating a design or adding an effect does not complete the build or replace the existing lesson checkpoint.';

const RESOURCE_GROUPS = [
  { title: 'Design systems, tokens and AI guidance', names: ['Design Systems Repo', 'Better Design', 'Design Taste'] },
  { title: 'Core components and reusable layouts', names: ['shadcn/ui', 'shadcn.io', 'HeroUI Pro', 'UI Layouts'] },
  { title: 'Optional text, motion and icon polish', names: ['Trickle UI Kit', 'Motion Primitives', 'Cursify', 'Hyperiux Components', 'Magic UI', 'UI Icons'] },
  { title: 'Advanced canvas and shader effects', names: ['Paper Shaders', 'Canvas UI'] },
  { title: 'Design exploration and alternative styling', names: ['InstaLanding.ai', '21st.dev Magic Chat / Canvas', 'Superdesign', 'styled-components', 'Rebass'] },
];

export function withWebsiteDesignResources(stage: GuidedStage): GuidedStage {
  if (stage.id !== 'prototype' || stage.instructions.includes(WEBSITE_RESOURCE_GUIDE_TITLE)) return stage;
  const instructions = [...stage.instructions, WEBSITE_RESOURCE_GUIDE_TITLE];
  const citations = [...(stage.citations ?? [])];
  for (const group of RESOURCE_GROUPS) {
    instructions.push(group.title);
    for (const name of group.names) {
      const resource = WEBSITE_DESIGN_RESOURCES.find((entry) => entry.name === name)!;
      citations.push({ instructionIndex: instructions.length, label: `Explore ${resource.name}`, url: resource.url });
      instructions.push(`${resource.name}: ${resource.description}`);
    }
  }
  instructions.push(WEBSITE_DESIGN_PRACTICE, 'Build the input-to-output workflow first, choose one compatible component system, and add polish only when it helps the user. Do not install all twenty resources or pay for a tool to complete this optional guide. These references are additional course material, not part of the original source slides, and do not change the lesson checkpoint or estimated course time.');
  return {
    ...stage,
    instructions,
    citations,
  };
}
