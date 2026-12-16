<!-- ABOUTME: Round 4 content/privacy verification of the eight flagged teaching claims and the remaining author/owner decisions. -->
<!-- ABOUTME: Sources are cited; nothing here was generated or substituted for missing authentic assets. -->

# Round 4 — teaching claims, assets and owner decisions

All lesson text referenced below is the learner copy in `src/data/courseTemplates/imported/authoritative/remaining_courses_student.json`. The app bundle imports only that file and the manifest; presenter-note text (`remaining_courses_content.json`, `instructor_review.md`) is imported by tests only.

## Eight flagged claims

| Lesson | Claim in learner copy | Authoritative check | Result |
|---|---|---|---|
| C1 l04 ML types | Supervised = labeled examples; unsupervised = patterns in unlabeled data; reinforcement = action and feedback; tax scenarios are illustrative | Google for Developers, "What is Machine Learning?" (supervised/unsupervised/reinforcement/generative) | Definitions consistent. Tax examples are already labeled "not verified claims about any named vendor". No change. |
| C1 l05 LLM / hybrid tax | LLMs interpret/generate text; a tax chatbot needs verified sources and human review | Same Google intro (generative AI learns patterns to create content) | Consistent and appropriately cautious. No change. |
| C2 l05 grounding / structured output | Search/Maps/document grounding vs. JSON structured output; JSON is not proof of truth | Gemini API docs: "Grounding with Google Search" and "Structured outputs" (JSON Schema) | Consistent. No change. |
| C2 l06 AI Studio controls | Temperature, output token limit, seed, top-p, top-k, streaming, structured output, code execution, function calling; values are source-era | Google Cloud "Content generation parameters" (Dec 2026) and Gemini API `GenerationConfig` | Parameters exist, but Google now states that for Gemini 3.6 Flash and later custom temperature/top-p/top-k values are ignored and topK is fixed on some models. **Author decision:** the guided activity ("two supported temperature settings") still works only on models that honor temperature; recommended added sentence: "Some current Gemini models ignore custom temperature, top-p and top-k; pick a model that shows these controls or note that the setting had no effect." Not edited without author signoff. |
| C3 l02 deepfakes | Kangaroo-on-a-plane clip is fabricated; discussion exercise | Lead Stories / Forbes fact checks (May 2025): clip is AI-generated, first posted by an AI-content account | "Fabricated" is supported. Presenter-note summary is a neutral paraphrase with no personal or instructor-only detail; appropriate for learners. No change. |
| C3 l03 hallucinations / legal | Reporting about AI-generated false legal citations | Mata v. Avianca, S.D.N.Y. sanctions order, June 22 2023 (fake ChatGPT citations; $5,000 sanctions) | Supported; copy already says "historical examples from the source deck". Optional: cite the case by name. |
| C5 l04 ATS filtering | Keyword filtering example; real ATS products differ | HBS/Accenture "Hidden Workers: Untapped Talent" (2021): automated hiring filters exclude qualified candidates | Consistent with the caveat. No change. |
| C5 l05 automation stats | Deck states 27% / "2 additional hours" context switching, 80%/20% low-value work, 15/20/40/25% use-case split, and an AWS developer quote | AWS "What's New" Dec 3 2024 (Amazon Q Developer) contains the quoted sentence | AWS quote **verified** (Dec 2024, vendor claim, "developers report"). The 27%, 80%/20% and 15/20/40/25% figures have **no source found**; copy already calls them "presentation claims pending independent source verification". **Author decision:** supply sources or remove the numbers before release. |

Sources: developers.google.com/machine-learning/intro-to-ml/what-is-ml · aistudio.google.com/docs/google-search · aistudio.google.com/docs/structured-output · docs.cloud.google.com/gemini/platform/models/capabilities/content-generation-parameters · leadstories.com/hoax-alert/2025/05/fact-check-emotional-support-kangaroo-airport-plane-flight.html · ctd.uscourts.gov/sites/default/files/Mata-v.-Avianca.pdf · hbs.edu/managing-the-future-of-work/research/hidden-workers-untapped-talent · aws.amazon.com/about-aws/whats-new/2024/12/amazon-q-developer-generate-documentation-source-code/

## Missing authentic assets (no replacements made)

| Lesson | Slides | Needed from author |
|---|---|---|
| c1-l03 | 21–22 | Original slide render or picture objects |
| c2-l02 | 37 | Original slide render or picture object |
| c3-l04 | 64 | Original slide render or picture object |
| c5-l01 | 95–97 | Original slide renders or picture objects |
| Course 4 | 93–94 | Decide: supply renders, or keep text-only (cited, no image supplied) |

## Privacy and release artifacts

- Slide 47: the app maps the lesson to the redacted pointer only. The original unredacted pointer file `src/assets/guided-labs/gae/course2_lesson12_slide47_2.jpg.asset.json` is still in the source tree, unreferenced, and its CDN object still exists. **Owner decision:** remove the pointer and delete the CDN object (project rules forbid deleting files without approval). Slide 47 sample addresses: fictional status is not confirmed — author to confirm.
- Historical private links remain in earlier draft commits. **Owner decision:** release by squashing the reviewed clean tree into main (no history rewrite of the draft without approval).
- Author-only files (`remaining_courses_content.json`, `instructor_review.md`, handoff notes) are not imported by the app; confirm whether they should ship in the repository at all.

## Superseded on 2026-12-16

The "Missing authentic assets" table above is superseded: slides 21–22, 37, 64 and 95–97 are text-only in the source and are shown as text cards; slide 94 holds a poster and video awaiting an owner decision. The C2 l06 and C5 l05 author decisions were resolved in later rounds. See `round6-current-state.md`.
