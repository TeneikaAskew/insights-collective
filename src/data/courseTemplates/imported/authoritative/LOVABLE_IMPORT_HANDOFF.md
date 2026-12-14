# Lovable — remaining four courses content handoff

The ZIP contains authored lessons for Courses 1, 2, 3, 5. Course 4 and both optional labs already exist in the integration draft and **must not be overwritten**.

1. Read `remaining_courses_content.json` as authoritative content. Import only these 24 lessons into the existing Guided Lesson/standard page renderer. Do not redesign LMS or create PPTX converter.
2. Use unchanged lesson `id`, titles, source slides, objectives, explanation, activity, editable prompt, reflection, checkpoint, time estimate and asset references. Render as image-led interactive pages where appropriate.
3. Images in `assets/` are extracted original embedded image files, not full-slide screenshots. Preserve their source slide caption and alt text, and provide zoom where useful. Some source slides are editable diagrams or video frames not represented by extracted raster media. Avoid pretending one embedded image is the complete slide.
4. Keep all courses unpublished until instructor reviews accuracy and images. Preserve original course 4 and bonus labs.
5. Warnings for content: source-era Google controls require current confirmation; quantitative source claims and specific vendor implementation claims should be verified before public release.
6. Use a dry-run unique-ID and title check against existing hosted DB before any insert. Do not seed against live DB or merge until separately approved.
7. Keep authored instructional prose distinguished from verbatim slide text and presenter note excerpts.
8. Run tests for source traceability, image loading, accessible alt, prompt copy/edit, explicit checkpoints, expected optional lab behavior, responsive layout.

File counts: 4 courses / 24 lessons / 37 images.
