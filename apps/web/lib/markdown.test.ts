import { describe, expect, it } from 'vitest';
import { markdownToHtml, tiptapJsonToMarkdown } from './markdown';

describe('markdown helpers', () => {
  it('converts markdown headings, lists, blockquotes, and inline marks to safe HTML', () => {
    const html = markdownToHtml(
      '## Agenda\n\n- **Keynote** talk\n- *Hands-on* lab\n\n> Bring a laptop <script>alert(1)</script>',
    );

    expect(html).toContain('<h2>Agenda</h2>');
    expect(html).toContain('<ul><li><p><strong>Keynote</strong> talk</p></li><li><p><em>Hands-on</em> lab</p></li></ul>');
    expect(html).toContain('<blockquote><p>Bring a laptop &lt;script&gt;alert(1)&lt;/script&gt;</p></blockquote>');
  });

  it('serializes TipTap JSON back into clean Markdown', () => {
    const md = tiptapJsonToMarkdown({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Overview' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Ship ' },
            { type: 'text', text: 'fast', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' in person.' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Track A' }] }],
            },
          ],
        },
        { type: 'horizontalRule' },
      ],
    });

    expect(md).toBe('## Overview\n\nShip **fast** in person.\n\n- Track A\n\n---');
  });
});
