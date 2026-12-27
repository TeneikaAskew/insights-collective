// ABOUTME: Renders the small inline markup used by the Game Plan content: **bold**, *italic*, ***both*** and [label](url).
// ABOUTME: Builds React nodes directly, so content strings are never injected as HTML.

import React from 'react';

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|\*([^*]+)\*/g;

const isExternal = (href: string) => /^https?:\/\//i.test(href);

function renderInline(text: string, keyPrefix = 'i'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let index = 0;

  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const key = `${keyPrefix}-${index++}`;
    const [, linkLabel, href, boldItalic, bold, italic] = match;

    if (linkLabel !== undefined && href !== undefined) {
      nodes.push(
        <a
          key={key}
          href={href}
          className="font-medium text-primary underline underline-offset-2 hover:no-underline"
          {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {renderInline(linkLabel, key)}
        </a>,
      );
    } else if (boldItalic !== undefined) {
      nodes.push(
        <strong key={key}>
          <em>{boldItalic}</em>
        </strong>,
      );
    } else if (bold !== undefined) {
      nodes.push(<strong key={key}>{renderInline(bold, key)}</strong>);
    } else if (italic !== undefined) {
      nodes.push(<em key={key}>{italic}</em>);
    }
    last = start + match[0].length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const InlineText: React.FC<{ text: string }> = ({ text }) => <>{renderInline(text)}</>;

export default InlineText;
