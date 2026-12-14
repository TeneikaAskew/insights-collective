// ABOUTME: Guards the Google AI Essentials draft manifest: slide spans, draft state, provenance and optional labs.
// ABOUTME: Pure data checks; no database or network access.

import { describe, expect, it } from 'vitest';
import { GOOGLE_AI_ESSENTIALS_MANIFEST as M } from '../googleAiEssentialsManifest';

describe('Google AI Essentials manifest', () => {
  it('orders five DRAFT courses over the agreed slide spans', () => {
    expect(M.courses.map((c) => [c.order, c.slideSpan])).toEqual([[1, [1, 31]], [2, [32, 59]], [3, [60, 64]], [4, [65, 94]], [5, [95, 110]]]);
    expect(M.courses.every((c) => c.publication === 'DRAFT')).toBe(true);
  });

  it('never labels outline content as coming from the source deck', () => {
    M.courses.filter((c) => c.order !== 4).forEach((c) => {
      c.lessons.forEach((l) => {
        expect(l.titleProvenance).toBe('author-verified-mapping');
        expect(l.objective).toBeNull();
        expect(l.durationMinutes).toBeNull();
        expect(l.contentStatus).toBe('needs-authoring');
      });
      expect(c.learnerOutcomes).toEqual([]);
    });
  });

  it('maps every slide 1–110 to exactly one course, with outline lessons covering their span', () => {
    const owner = new Map<number, number>();
    M.courses.forEach((c) => {
      for (let s = c.slideSpan[0]; s <= c.slideSpan[1]; s++) {
        expect(owner.has(s)).toBe(false);
        owner.set(s, c.order);
      }
      if (c.order !== 4) {
        const covered = c.lessons.flatMap((l) => l.slides ?? []);
        expect(covered).toEqual(Array.from({ length: c.slideSpan[1] - c.slideSpan[0] + 1 }, (_, i) => c.slideSpan[0] + i));
      }
    });
    expect(owner.size).toBe(110);
  });

  it('gives Course 4 seven imported lessons and two optional labs that do not count', () => {
    const c4 = M.courses[3];
    expect(c4.lessons).toHaveLength(7);
    expect(c4.lessons.every((l) => l.contentStatus === 'imported' && l.slides)).toBe(true);
    expect(c4.optionalLabs.map((l) => l.durationMinutes)).toEqual([45, 80]);
    expect(c4.optionalLabs.every((l) => l.countsTowardCompletion === false)).toBe(true);
  });

  it('only lists earlier courses as prerequisites', () => {
    M.courses.forEach((c) => c.prerequisites.forEach((p) => expect(p).toBeLessThan(c.order)));
  });
});
