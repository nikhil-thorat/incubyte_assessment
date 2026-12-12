'use client';

import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Undo2,
} from 'lucide-react';
import { markdownToHtml, tiptapJsonToMarkdown } from '@/lib/markdown';

interface MarkdownEditorProps {
  id?: string;
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
}

export default function MarkdownEditor({
  id = 'event-description-editor',
  value,
  onChange,
  placeholder = 'Write about the agenda, speakers, and what to bring. Type ##, -, 1., or > to format live…',
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<'rich' | 'markdown'>('rich');
  const lastEmittedRef = useRef(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: markdownToHtml(value),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id,
        class: 'md-editor-content',
        'aria-label': 'Event description',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const nextMarkdown = tiptapJsonToMarkdown(currentEditor.getJSON());
      lastEmittedRef.current = nextMarkdown;
      onChange(nextMarkdown);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    editor.commands.setContent(markdownToHtml(value), { emitUpdate: false });
  }, [editor, value]);

  function switchMode(nextMode: 'rich' | 'markdown') {
    if (nextMode === 'rich' && editor) {
      editor.commands.setContent(markdownToHtml(value), { emitUpdate: false });
      lastEmittedRef.current = value;
    }
    setMode(nextMode);
  }

  return (
    <div className="md-editor-shell">
      <div className="md-editor-toolbar" role="toolbar" aria-label="Formatting options">
        <div className="md-toolbar-group">
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Heading 2"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('heading', { level: 2 }))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Heading 3"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('heading', { level: 3 }))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 size={15} aria-hidden="true" />
          </button>
          <span className="md-toolbar-sep" aria-hidden="true" />
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Bold"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('bold'))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Italic"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('italic'))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic size={15} aria-hidden="true" />
          </button>
          <span className="md-toolbar-sep" aria-hidden="true" />
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Bullet list"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('bulletList'))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Numbered list"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('orderedList'))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Quote"
            aria-pressed={mode === 'rich' && Boolean(editor?.isActive('blockquote'))}
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Divider"
            disabled={mode !== 'rich' || !editor}
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <span className="md-toolbar-sep" aria-hidden="true" />
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Undo"
            disabled={mode !== 'rich' || !editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="md-tool-btn"
            aria-label="Redo"
            disabled={mode !== 'rich' || !editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="md-mode-switch" role="group" aria-label="Editor mode">
          <button
            type="button"
            aria-pressed={mode === 'rich'}
            onClick={() => switchMode('rich')}
          >
            Live
          </button>
          <button
            type="button"
            aria-pressed={mode === 'markdown'}
            onClick={() => switchMode('markdown')}
          >
            <Code2 size={13} aria-hidden="true" /> Markdown
          </button>
        </div>
      </div>

      {mode === 'rich' ? (
        <EditorContent editor={editor} />
      ) : (
        <textarea
          id={id}
          className="md-raw-textarea"
          aria-label="Event description markdown"
          value={value}
          rows={9}
          placeholder={placeholder}
          onChange={(event) => {
            lastEmittedRef.current = event.target.value;
            onChange(event.target.value);
          }}
        />
      )}

      <div className="md-editor-footer">
        <span>
          {mode === 'rich'
            ? 'Live Markdown: type ##, -, 1., >, or **text** as you write.'
            : 'Raw Markdown mode — switch back to Live to preview and format.'}
        </span>
        <span>{value.length.toLocaleString('en-IN')} / 10,000</span>
      </div>
    </div>
  );
}
