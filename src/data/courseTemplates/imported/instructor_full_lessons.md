# HBCU Horizons — Instructor-Ready Bonus Lab

**Status:** Optional lab, not part of required Course 4 completion.  **Total:** 80 minutes.

**Promise:** “You belong somewhere great.”

## Instructor framing

Students develop a culturally affirming college-discovery and mentorship prototype. The app centers student agency, belonging, HBCU excellence, and transparent school-fit explanations. The goal is a working classroom prototype, **not** a live admissions advisor, admissions prediction model, or youth-data service.

### Materials

Gemini, Google Stitch, Google AI Studio (Build mode), source screenshots from the class, fictional student profile, and non-live sample school records. Screenshots are historical class examples and not guaranteed to match current Google interfaces.

### Learning outcomes

- Define a student-centered product problem and non-stigmatizing value proposition.
- Map a connected onboarding, discovery, school profile, mentor, and follow-up journey.
- Apply an original culturally affirming visual system without copying protected show assets.
- Produce a navigable prototype and verify core interactions.
- Identify risks involving minors’ privacy, unsupported admissions claims, recommendation fairness, and data provenance.

## Six instructor-ready lessons

### 1. Start with the mission (10 min)

**Tool:** Gemini

**Learning objective:** Define whom the app serves, the real challenge it addresses, and how students should feel.

**Facilitator script and activity:** Open Gemini. Describe a college exploration experience that celebrates Black students’ abilities, aspirations, identities, and choices. Write the problem, audience, value promise, and ethical boundaries before picking features.

**Student deliverable:** A product brief: problem statement, audience, tagline, desired emotional experience, and success criteria.

**Completion checkpoint:** I can explain the student problem and the promise “You belong somewhere great” without framing HBCUs as alternatives of lesser value.

**Copy-ready full prompt**

```text
Act as a supportive product strategist. Help me define a mobile-first HBCU discovery and mentorship product called HBCU Horizons / Legacy & Light. Vision: “You belong somewhere great.” Audience: Black high school students with diverse academic backgrounds, interests, finances, family structures and goals. The product must build confidence and help users find HBCUs that fit their interests, academic preparation, programs, affordability, location, culture and support needs. Ask me up to five focused questions, one at a time. Then write: (1) problem statement, (2) who this helps and whose needs might be overlooked, (3) value proposition, (4) emotional promise, (5) measurable success criteria, (6) risks and safeguards. Never use deficit-based language or treat rejection from a PWI as proof of failure.
```

### 2. Map the student journey (12 min)

**Tool:** Gemini

**Learning objective:** Turn the vision into a connected first-time student experience.

**Facilitator script and activity:** Use your product brief to map a realistic student journey. Define what the student does at each step, where Coach Nia appears, and which information can be explored anonymously before creating an account.

**Student deliverable:** A mobile sitemap and flow: Welcome → Discover My Potential → HBCU Fits → School Profile/Compare → Coach Nia → My Journey.

**Completion checkpoint:** I have a student journey, an MVP screen list, and clear reasons for collecting each piece of information.

**Copy-ready full prompt**

```text
Using my HBCU Horizons product brief, design a mobile-first student journey. Include Welcome & Coach Nia, Discover My Potential, Find My HBCU Fit, School Discovery & Comparison, My Future Path, Confidence Corner, Application Coaching, My College Journey, optional Family/Mentor Hub, and Profile & Preferences. For each major screen give student goal, key action, data needed, next screen, emotional tone, accessibility requirement and privacy consideration. Keep onboarding conversational rather than resembling an admissions application. Let students skip sensitive questions and revise preferences. Group screens into an achievable MVP versus later releases. Do not promise admissions or invented school matches.
```

### 3. Create the cultural design system (12 min)

**Tool:** Stitch

**Learning objective:** Give the product a distinctive identity grounded in belonging, aspiration, and authentic visual storytelling.

**Facilitator script and activity:** In Google Stitch, start with the written product brief. Use the supplied screenshots as references: the Regal Radiance style board, Discover screen, North Carolina A&T profile, and Coach Nia. Preserve an original visual identity; do not reproduce black-ish branding or characters.

**Student deliverable:** One design system plus interconnected mobile screens for onboarding and school exploration.

**Completion checkpoint:** Typography, colors, images, components, and navigation are consistent across screens.

**Copy-ready full prompt**

```text
Design a premium, mobile-first interactive prototype for “Legacy & Light — HBCU Horizons.” Brand promise: “You belong somewhere great.” Create an ORIGINAL visual identity inspired by warmth, humor, family, cultural pride and authentic storytelling, without copying any television-show assets or characters. Use regal purple, warm gold, cream, contemporary readable typography, restrained icons, and authentic licensed imagery of Black students and HBCU campus life. Screens: welcome with Coach Nia, Discover My Potential conversational onboarding, HBCU recommendations with clear why-it-fits explanations, detailed school profile with Academics / Cost & Aid / The Yard / Voices tabs, compare and save schools, AI mentor, and My College Journey. Include accessible focus states, clear mobile navigation, legible type, and empty/error states. Do not invent factual scholarship or admission figures; use labeled placeholders until verified data is integrated.
```

### 4. Refine the matching and mentor screens (12 min)

**Tool:** Stitch

**Learning objective:** Improve the two experiences students will rely on most: school fit and supportive mentorship.

**Facilitator script and activity:** Refine the recommendation explanation, school profile, and Coach Nia interactions. Compare multiple design iterations. Use the A&T and Coach Nia screenshots to discuss hierarchy, badge sizing, tabs, navigation, and supporting copy.

**Student deliverable:** Revised school profile, match explanation, and Coach Nia coaching screen with clear reasoning.

**Completion checkpoint:** School matches are explainable, student-adjustable, non-stigmatizing, and visibly distinguish sample values from verified facts.

**Copy-ready full prompt**

```text
Review the current HBCU Horizons mobile designs. Refine: (1) a Discover screen that asks about interests, strengths, extracurriculars, college environment and optional academic/financial preferences; (2) the North Carolina A&T school profile with Academics, Cost & Aid, The Yard and Voices tabs; and (3) Coach Nia’s AI mentor panel with encouraging, practical follow-up suggestions. Improve legibility, badge sizes, tab behavior, clear why-this-school-matches explanations, and transparent source/status labels. Do NOT say “98% admission chance,” invent current tuition/scholarships, or make unsupported match percentages. If a match indicator is shown, label it illustrative until the scoring method is validated. Keep a respectful, original cultural voice.
```

### 5. Build a connected prototype (20 min)

**Tool:** AI Studio

**Learning objective:** Turn static designs into a usable application with functioning navigation and state.

**Facilitator script and activity:** Bring the screen descriptions or supported design export into AI Studio Build mode. Keep the experience safe with fictional student profile data and clearly labeled sample school data. Do not create a real youth-data backend or claim a live Gemini mentor.

**Student deliverable:** A functional prototype supporting onboarding, saved schools, school comparison, and a scripted Coach Nia demonstration.

**Completion checkpoint:** I tested navigation, preference changes, school comparison, saving schools, and error or missing-data states.

**Copy-ready full prompt**

```text
Build a mobile-first React + TypeScript prototype for HBCU Horizons / Legacy & Light based on the approved Stitch screens. Implement working navigation and local-only sample state for: Welcome with Coach Nia, Discover My Potential, explainable HBCU fit cards with adjustable preferences, school profile tabs, saved schools, compare view, My Journey, and mentor chat MOCK responses. All school data and student profiles must be conspicuously labeled SAMPLE / NOT VERIFIED. Do not hard-code fabricated live tuition, scholarships, admissions probabilities, or real minors’ personal data. Do not imply actual Gemini API integration; provide a clearly separated future interface/service adapter. Include accessible controls, empty states, privacy-by-default, and no login or backend for this classroom prototype. Test the main flows; identify what genuinely works versus what remains a mock.
```

### 6. Test, reflect, and showcase (14 min)

**Tool:** Review

**Learning objective:** Evaluate whether the prototype is usable, fair, truthful, and supportive.

**Facilitator script and activity:** Walk through the app as students with different priorities. Check whether recommendations change when goals change, whether unknown institutional facts are correctly marked, and whether the mentor supports student agency rather than writing fabricated applications.

**Student deliverable:** A short presentation: problem, target learner, design decisions, three working interactions, three risks, and next steps.

**Completion checkpoint:** I recorded what was actually tested, named missing data or integrations, and explained how students stay in control.

**Copy-ready full prompt**

```text
Review my HBCU Horizons prototype as a youth-centered product tester. Audit a first-time student journey, optional-data choices, recommendation transparency, screen-reader and keyboard access, different interests/budgets/academic profiles, privacy for users under 18, supportive rejection messaging, and data provenance. Check for fabricated tuition, scholarships, program offerings or admissions odds. Distinguish demonstrated functionality from scripted placeholder behavior. Produce a test matrix with expected/actual result, defects, evidence and severity; then draft a concise showcase that includes the student problem, how the prototype helps, design iteration evidence, what I tested and what remains unverified. Do not invent test results.
```

## Visual source guide

- **Concept board and early screens** (`image.webp`): Original class screenshot showing HBCU Horizons, black-ish mood references, Regal Radiance design board and early discovery/profile screens.
- **Discover and North Carolina A&T profile** (`image(1).webp`): Original class screenshot showing iterative screen generation and refinement of discovery and school profile screens.
- **Coach Nia, full prototype and refinements** (`image(2).webp`): Original class screenshot showing Coach Nia, prototype composition, and typography/badge refinements.

## Instructor safeguards

- Treat the screenshots as evidence of design evolution, not proof that the AI or recommendations were implemented.
- Use fictional learner profiles; collect no student grades, names, exact addresses or family information in a public classroom demo.
- Do not publish simulated tuition, scholarships, program availability or admissions odds as facts.
- Separate a scripted Coach Nia sample from any live Gemini integration.
- Let students critique language and defaults without treating all Black students as one uniform audience.
- Encourage students to explore HBCUs as excellent first-choice institutions, not “backup schools.”

## Reflection and assessment rubric

| Criterion | Evidence |
|---|---|
| Student-centered purpose | Problem + user needs explicitly documented |
| Design coherence | Consistent navigation and visual language |
| Functional prototype | Core flows tested with results |
| Transparent recommendations | Fit reasons and missing institutional data stated |
| Safety and equity | Youth privacy, bias, access and uncertainty reviewed |
| Honest showcase | Clearly distinguishes actual functionality from proposed features |
