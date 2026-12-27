// ABOUTME: Renders one Game Plan section's content blocks (lists, tables, scales, cards, templates, images).
// ABOUTME: Pure presentation: every string comes from src/data/gamePlan.ts.

import React, { useState } from 'react';
import { Check, Copy, Lightbulb, MessageCircleQuestion, StickyNote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { GamePlanBlock, ListItem } from '@/data/gamePlan';
import InlineText from './InlineText';

/** The guide's own palette, taken from the Google Doc. */
export const GAME_PLAN_GOLD = 'text-[#b45f06] dark:text-[#f0a35e]';
export const GAME_PLAN_PURPLE = 'text-[#351c75] dark:text-[#b4a7d6]';
const TABLE_HEAD = 'bg-[#fce5cd] text-foreground dark:bg-[#5c3a14] dark:text-white';

const Bullets: React.FC<{ items: Array<string | ListItem>; ordered?: boolean; depth?: number }> = ({
  items,
  ordered,
  depth = 0,
}) => {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag
      className={cn(
        'space-y-2 pl-6',
        ordered ? 'list-decimal' : depth === 0 ? 'list-disc' : depth === 1 ? 'list-[circle]' : 'list-[square]',
        depth > 0 && 'mt-2',
      )}
    >
      {items.map((item, i) => {
        const entry = typeof item === 'string' ? { text: item } : item;
        return (
          <li key={i} className="leading-relaxed marker:text-[#b45f06]">
            <InlineText text={entry.text} />
            {entry.children && entry.children.length > 0 && <Bullets items={entry.children} depth={depth + 1} />}
          </li>
        );
      })}
    </Tag>
  );
};

const CopyTemplate: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <figure className="rounded-lg border-l-4 border-[#351c75] bg-muted/50 p-4 space-y-3">
      <figcaption className="text-sm font-medium text-muted-foreground">
        <InlineText text={title} />
      </figcaption>
      <blockquote className="font-semibold leading-relaxed">{text}</blockquote>
      <Button type="button" variant="outline" size="sm" onClick={copy} className="gap-2">
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy template'}
      </Button>
    </figure>
  );
};

const imageWidth = { sm: 'max-w-xs', md: 'max-w-md', lg: 'max-w-3xl' } as const;

export const GamePlanBlockView: React.FC<{ block: GamePlanBlock }> = ({ block }) => {
  switch (block.type) {
    case 'paragraph':
      return (
        <p className="leading-relaxed">
          <InlineText text={block.text} />
        </p>
      );
    case 'heading':
      return (
        <h3 className={cn('text-lg font-semibold pt-2', GAME_PLAN_PURPLE)}>
          <InlineText text={block.text} />
        </h3>
      );
    case 'list':
      return <Bullets items={block.items} ordered={block.ordered} />;
    case 'table': {
      // Wide tables (the 8-column research template) scroll sideways rather than
      // squeezing each column to a few words per line.
      const cellWidth = block.headers.length > 5 ? 'min-w-[11rem]' : 'min-w-[6rem]';
      return (
        <div className="space-y-2">
          {block.caption && (
            <p className="text-sm">
              <InlineText text={block.caption} />
            </p>
          )}
          <div
            className="overflow-x-auto rounded-lg border"
            tabIndex={0}
            role="region"
            aria-label="Scrollable table"
            data-arrow-scroll
          >
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className={TABLE_HEAD}>
                  {block.headers.map((header) => (
                    <th key={header} scope="col" className="px-3 py-2 text-left font-semibold border-b whitespace-nowrap">
                      <InlineText text={header} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r} className="even:bg-muted/40">
                    {row.map((cell, c) =>
                      c === block.rowHeaderColumn ? (
                        <th key={c} scope="row" className="px-3 py-2 text-left font-medium align-top border-b min-w-[8rem]">
                          <InlineText text={cell} />
                        </th>
                      ) : (
                        <td key={c} className={cn('px-3 py-2 align-top border-b', cellWidth)}>
                          <InlineText text={cell} />
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    case 'scale':
      return (
        <div className="rounded-lg border p-4 space-y-3">
          <p className="font-semibold">
            <InlineText text={block.title} />
          </p>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {block.levels.map((level) => (
              <li key={level.label} className="rounded-md bg-muted/50 p-3">
                <span className={cn('block text-sm font-bold', GAME_PLAN_GOLD)}>
                  <InlineText text={level.label} />
                </span>
                <span className="block text-sm">
                  <InlineText text={level.text} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'cards':
      return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {block.cards.map((card) => (
            <div key={card.title} className="rounded-lg border bg-card p-4 space-y-2">
              <h4 className={cn('font-semibold', GAME_PLAN_GOLD)}>
                <InlineText text={card.title} />
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {card.items.map((item, i) => (
                  <li key={i}>
                    <InlineText text={item} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    case 'callout': {
      const Icon = block.tone === 'tip' ? Lightbulb : StickyNote;
      return (
        <div
          className={cn(
            'flex gap-3 rounded-lg border p-4',
            block.tone === 'tip' ? 'border-[#b45f06]/40 bg-[#fce5cd]/40 dark:bg-[#5c3a14]/30' : 'bg-muted/50',
          )}
        >
          <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', GAME_PLAN_GOLD)} aria-hidden />
          <div className="space-y-1">
            {block.title && (
              <p className="font-semibold">
                <InlineText text={block.title} />
              </p>
            )}
            <p className="leading-relaxed">
              <InlineText text={block.text} />
            </p>
          </div>
        </div>
      );
    }
    case 'questions':
      return (
        <div className="rounded-lg border p-4 space-y-3">
          <p className="flex items-center gap-2 font-semibold">
            <MessageCircleQuestion className={cn('h-5 w-5 shrink-0', GAME_PLAN_PURPLE)} aria-hidden />
            <InlineText text={block.title} />
          </p>
          <ol className="space-y-2">
            {block.questions.map((question, i) => (
              <li key={i} className="flex gap-3">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#351c75] text-xs font-bold text-white"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="leading-relaxed">
                  <InlineText text={question} />
                </span>
              </li>
            ))}
          </ol>
          {block.footer && (
            <p className="text-sm text-muted-foreground">
              <InlineText text={block.footer} />
            </p>
          )}
        </div>
      );
    case 'template':
      return <CopyTemplate title={block.title} text={block.text} />;
    case 'image':
      return (
        <figure className={cn('mx-auto w-full space-y-2', imageWidth[block.size ?? 'md'])}>
          <img src={block.src} alt={block.alt} loading="lazy" className="w-full rounded-lg border" />
          {block.caption && (
            <figcaption className="text-center text-sm text-muted-foreground">
              <InlineText text={block.caption} />
            </figcaption>
          )}
        </figure>
      );
    default:
      return null;
  }
};

const GamePlanBlocks: React.FC<{ blocks: GamePlanBlock[] }> = ({ blocks }) => (
  <div className="space-y-6">
    {blocks.map((block, i) => (
      <GamePlanBlockView key={i} block={block} />
    ))}
  </div>
);

export default GamePlanBlocks;
