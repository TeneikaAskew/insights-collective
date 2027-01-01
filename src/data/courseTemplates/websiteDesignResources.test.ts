// ABOUTME: Verifies the optional resource guide stays scoped to Course 2 Personal Branding.
// ABOUTME: Checks citation alignment and preserves lesson completion and timing.

import { describe, expect, it } from 'vitest';
import { AUTHORED_COURSE_TEMPLATES } from './googleAiEssentialsCourses';
import { withWebsiteDesignResources, WEBSITE_DESIGN_RESOURCES } from './websiteDesignResources';

describe('website design resource guide', () => {
  const stage = AUTHORED_COURSE_TEMPLATES[2].lessons[3].stage;

  it('attaches eight links to the matching resource descriptions', () => {
    for (const resource of WEBSITE_DESIGN_RESOURCES) {
      const citation = stage.citations?.find((c) => c.url === resource.url);
      expect(citation).toBeDefined();
      expect(stage.instructions[citation!.instructionIndex]).toBe(`${resource.name}: ${resource.description}`);
    }
  });

  it('preserves the checkpoint and duration and does not duplicate the guide', () => {
    expect(stage.durationMinutes).toBe(12);
    expect(stage.expectedOutput).toBe('Original and revised bullet with a fact-check note.');
    expect(withWebsiteDesignResources(stage)).toBe(stage);
  });

  it('leaves other lessons unchanged', () => {
    const other = AUTHORED_COURSE_TEMPLATES[2].lessons[0].stage;
    expect(withWebsiteDesignResources(other)).toBe(other);
    expect(other.instructions.join(' ')).not.toContain('Optional website design and build resource guide');
  });
});
