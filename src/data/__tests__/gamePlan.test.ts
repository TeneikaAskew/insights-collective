// ABOUTME: Integrity checks for The Game Plan content: unique ids, chapter membership, real asset files, safe links.
// ABOUTME: Catches a typo'd section id or a missing image before it becomes a broken page.

import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  GAME_PLAN_PDF,
  GamePlanBlock,
  ListItem,
  gamePlanChapters,
  gamePlanSections,
} from '@/data/gamePlan';
import { resolveGoverningPaths } from '@/config/pageManifest';

const publicFile = (url: string) => path.join(process.cwd(), 'public', url);

/** Every inline string in a block, so link checks see all of them. */
const strings = (block: GamePlanBlock): string[] => {
  const fromItems = (items: Array<string | ListItem>): string[] =>
    items.flatMap((item) => (typeof item === 'string' ? [item] : [item.text, ...fromItems(item.children ?? [])]));
  switch (block.type) {
    case 'paragraph':
    case 'heading':
      return [block.text];
    case 'list':
      return fromItems(block.items);
    case 'table':
      return [block.caption ?? '', ...block.headers, ...block.rows.flat()];
    case 'scale':
      return [block.title, ...block.levels.flatMap((level) => [level.label, level.text])];
    case 'cards':
      return block.cards.flatMap((card) => [card.title, ...card.items]);
    case 'callout':
      return [block.title ?? '', block.text];
    case 'template':
      return [block.title, block.text];
    case 'questions':
      return [block.title, ...block.questions, block.footer ?? ''];
    case 'image':
      return [block.caption ?? ''];
  }
};

describe('Game Plan content', () => {
  it('has unique section ids that are safe URL segments, and none named "all"', () => {
    const ids = gamePlanSections.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    // "all" is the one-page view's URL segment.
    expect(ids).not.toContain('all');
  });

  it('places every section in a known chapter, and every chapter has sections in reading order', () => {
    const chapterIds = gamePlanChapters.map((chapter) => chapter.id);
    for (const section of gamePlanSections) expect(chapterIds).toContain(section.chapterId);

    const order = gamePlanSections.map((section) => chapterIds.indexOf(section.chapterId));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const id of chapterIds) expect(order).toContain(chapterIds.indexOf(id));
  });

  it('covers every section from the guide’s table of contents', () => {
    expect(gamePlanSections.map((section) => section.title)).toEqual([
      'Conference Selection',
      'Self-Inventory',
      'Perform a Gap Analysis',
      'Networking Tools',
      'How to Network as an Introvert',
      'Networking Strategy',
      'Elevator Spiel',
      'Sponsors and Corporate Presence',
      'Target Companies',
      'Sponsor/Company Research Template',
      'How to Research',
      'Researching Events, Sessions, and Workshops',
      'Running Plays',
      'Time Outs',
      'Results',
      'Off Season',
    ]);
  });

  it('gives every section content', () => {
    for (const section of gamePlanSections) expect(section.blocks.length).toBeGreaterThan(0);
  });

  it('points every image at a file that ships in public/, with alt text', () => {
    const images = gamePlanSections.flatMap((section) =>
      section.blocks.filter((block): block is Extract<GamePlanBlock, { type: 'image' }> => block.type === 'image'),
    );
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(existsSync(publicFile(image.src)), image.src).toBe(true);
      expect(image.alt.trim().length).toBeGreaterThan(10);
    }
  });

  it('ships the downloadable PDF', () => {
    expect(existsSync(publicFile(GAME_PLAN_PDF))).toBe(true);
  });

  it('only links to https URLs', () => {
    const links = gamePlanSections
      .flatMap((section) => section.blocks.flatMap(strings))
      .flatMap((text) => Array.from(text.matchAll(/\]\(([^)]+)\)/g), (match) => match[1]));
    expect(links.length).toBeGreaterThan(0);
    for (const href of links) expect(href).toMatch(/^https:\/\//);
  });

  it('is governed by the Resources visibility toggle and its own child toggle', () => {
    expect(resolveGoverningPaths('/resources/game-plan')).toEqual(['/resources', '/resources/game-plan']);
    expect(resolveGoverningPaths('/resources/game-plan/self-inventory')).toEqual([
      '/resources',
      '/resources/game-plan',
    ]);
  });
});
