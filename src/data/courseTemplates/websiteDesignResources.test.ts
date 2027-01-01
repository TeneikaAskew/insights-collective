// ABOUTME: Verifies the optional resource guide stays scoped to Course 4 prototyping.
// ABOUTME: Checks citation alignment and preserves lesson completion and timing.

import { describe, expect, it } from 'vitest';
import { AUTHORED_COURSE_TEMPLATES } from './googleAiEssentialsCourses';
import { COURSE4_LESSONS } from './googleAiEssentials';
import { withWebsiteDesignResources, WEBSITE_DESIGN_RESOURCES } from './websiteDesignResources';

describe('website design resource guide', () => {
  const stage = COURSE4_LESSONS[4].stage;

  it('attaches twenty unique links to the matching resource descriptions', () => {
    expect(WEBSITE_DESIGN_RESOURCES).toHaveLength(20);
    expect(new Set(WEBSITE_DESIGN_RESOURCES.map((r) => r.url)).size).toBe(20);
    expect(stage.citations).toHaveLength(20);
    for (const resource of WEBSITE_DESIGN_RESOURCES) {
      const citation = stage.citations?.find((c) => c.url === resource.url);
      expect(citation).toBeDefined();
      expect(stage.instructions[citation!.instructionIndex]).toBe(`${resource.name}: ${resource.description}`);
    }
  });

  it('preserves the checkpoint and duration and does not duplicate the guide', () => {
    expect(stage.durationMinutes).toBe(25);
    expect(stage.checkpointLabel).toBe('I can demonstrate a working input-to-output interaction and name any simulated behavior.');
    expect(stage.sources[0].slides).toEqual([80, 81, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92]);
    expect(withWebsiteDesignResources(stage)).toBe(stage);
  });

  it('leaves other lessons unchanged', () => {
    const others = [...AUTHORED_COURSE_TEMPLATES[2].lessons, ...COURSE4_LESSONS.filter((l) => l.stage.id !== 'prototype')];
    for (const { stage: other } of others) {
      expect(withWebsiteDesignResources(other)).toBe(other);
      expect(other.instructions.join(' ')).not.toContain('Optional website design and build resource guide');
    }
  });
});
