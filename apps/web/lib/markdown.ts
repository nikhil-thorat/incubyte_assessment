import type { JSONContent } from '@tiptap/react';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<s>$1</s>');
  return out;
}

/**
 * Converts clean Markdown into HTML suitable for TipTap editor initialization.
 */
export function markdownToHtml(markdown: string): string {
  const trimmed = markdown.trim();
  if (!trimmed) return '<p></p>';

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      html.push('<hr />');
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 2;
      html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2] ?? '')}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? '')) {
        quoteLines.push((lines[i] ?? '').replace(/^>\s?/, ''));
        i += 1;
      }
      html.push(`<blockquote><p>${renderInlineMarkdown(quoteLines.join(' '))}</p></blockquote>`);
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i] ?? '')) {
        items.push(`<li><p>${renderInlineMarkdown((lines[i] ?? '').replace(/^[-*+]\s+/, ''))}</p></li>`);
        i += 1;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i] ?? '')) {
        items.push(`<li><p>${renderInlineMarkdown((lines[i] ?? '').replace(/^\d+\.\s+/, ''))}</p></li>`);
        i += 1;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !/^(#{1,3}\s|>\s?|[-*+]\s|\d+\.\s|(-{3,}|\*{3,}|_{3,})$)/.test(lines[i] ?? '')
    ) {
      paraLines.push(lines[i] ?? '');
      i += 1;
    }
    html.push(`<p>${renderInlineMarkdown(paraLines.join(' '))}</p>`);
  }

  return html.join('') || '<p></p>';
}

function serializeInline(nodes?: JSONContent[]): string {
  if (!nodes || nodes.length === 0) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '\n';
      if (node.type !== 'text') return serializeInline(node.content);

      let text = node.text ?? '';
      const marks = node.marks ?? [];
      for (const mark of marks) {
        if (mark.type === 'code') text = `\`${text}\``;
        else if (mark.type === 'bold') text = `**${text}**`;
        else if (mark.type === 'italic') text = `*${text}*`;
        else if (mark.type === 'strike') text = `~~${text}~~`;
      }
      return text;
    })
    .join('');
}

function serializeBlock(node: JSONContent): string {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(3, Math.max(1, Number(node.attrs?.level ?? 2)));
      const text = serializeInline(node.content).trim();
      return text ? `${'#'.repeat(level)} ${text}` : '';
    }
    case 'paragraph':
      return serializeInline(node.content).trim();
    case 'blockquote': {
      const inner = (node.content ?? []).map(serializeBlock).filter(Boolean).join('\n\n');
      return inner
        ? inner
            .split('\n')
            .map((line) => `> ${line}`)
            .join('\n')
        : '';
    }
    case 'bulletList': {
      return (node.content ?? [])
        .map((item) => {
          const inner = (item.content ?? []).map(serializeBlock).filter(Boolean).join(' ');
          return inner ? `- ${inner}` : '';
        })
        .filter(Boolean)
        .join('\n');
    }
    case 'orderedList': {
      return (node.content ?? [])
        .map((item, idx) => {
          const inner = (item.content ?? []).map(serializeBlock).filter(Boolean).join(' ');
          return inner ? `${idx + 1}. ${inner}` : '';
        })
        .filter(Boolean)
        .join('\n');
    }
    case 'horizontalRule':
      return '---';
    case 'codeBlock': {
      const code = serializeInline(node.content);
      return `\`\`\`\n${code}\n\`\`\``;
    }
    default:
      return (node.content ?? []).map(serializeBlock).filter(Boolean).join('\n\n');
  }
}

/**
 * Serializes a TipTap ProseMirror JSON document into clean Markdown.
 */
export function tiptapJsonToMarkdown(doc: JSONContent): string {
  const blocks = (doc.content ?? []).map(serializeBlock).filter((block) => block.trim().length > 0);
  return blocks.join('\n\n').trim();
}
