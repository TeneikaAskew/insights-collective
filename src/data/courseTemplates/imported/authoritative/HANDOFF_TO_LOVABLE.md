# Google AI Essentials — authoritative content handoff

Source: `Google AI Essentials v3 compressed.pptx`, directly reopened and verified at **110 slides**. This package is authored by ChatGPT, NOT guessed by Lovable.

## Boundaries

- Course 1: slides 1–31
- Course 2: slides 32–59
- Course 3: slides 60–64 (Bias & Harm, deepfake/hallucination examples, reducing bias/harm)
- Course 4: slides 65–94 (product problem framing starts at 65, not 67)
- Course 5: slides 95–110

Slides 65–66 are transition into product definition, answering "What problem are you solving?" and "Who are you helping?". They should be owned by Course 4. Slide 76 contains Harm & Bias in a product design sequence; reference it in Course 4's evaluation lesson, while Course 3 remains foundational responsible-AI instruction. Course 4's slide references should therefore include 65–68 where relevant, resolving the perceived overlap rather than altering source facts.

## Use in Lovable

- Keep all courses DRAFT until content/art, student UX and visibility are verified.
- Preserve existing GuidedLesson/GuidedLabEditor and Soft Studio; no new LMS.
- Import the provided lesson outlines as structured content for Courses 1,2,3,5; do not describe their short mappings as fully authored interactive lessons.
- Course 4 and HBCU labs already imported from the separate ChatGPT packages; retain full authored instructions and image references; do not overwrite with this concise mapping.
- Optional Game and HBCU labs must remain outside Course 4's required lesson completion calculation.
- Before any DB seed, confirm no existing course ID/slug collision and preserve existing seed publication gates.
- The instructor requests that ChatGPT author and extract slide content; Lovable should only integrate/render it.

## Deliverables

1. `five_course_authoritative_manifest.json` = five courses and lesson outline names with verified slide references.
2. `course_lesson_mapping.csv` = flat mapping for import/review.
3. `verified_slide_inventory.csv` = all 110 slides and excerpts for resolving mismatch.

**Note:** Some visual-only slides show no text. This is not proof that slides are blank; preserve original rendered slide and images during subsequent content conversion.
