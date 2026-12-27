// ABOUTME: Guards the learner content loaders and the module role check against the two QA-reported load failures.
// ABOUTME: General content reads must not embed quiz_questions; the role RPC must not run without a user id.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('learner content loads', () => {
  it('content item reads do not embed quiz_questions, which learners cannot read directly', () => {
    const src = read('src/services/canvasContentService.ts');
    expect(src).not.toMatch(/questions:quiz_questions\(/);
  });
  it('quiz players still fetch questions through the protected function', () => {
    expect(read('src/components/course/learn/InlineQuizPlayer.tsx')).toMatch(/get_quiz_questions_for_taking/);
  });
  it('the module page only calls is_course_instructor with a signed-in user id', () => {
    const src = read('src/components/course/CourseModulesList.tsx');
    expect(src).toMatch(/user\?\.id\s*\?\s*await Promise\.all/);
    expect(src).not.toMatch(/user_id_param: user\?\.id/);
  });
});
