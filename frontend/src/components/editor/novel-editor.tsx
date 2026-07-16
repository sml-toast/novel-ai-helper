/**小说编辑器 - 基于TipTap的富文本编辑器**/

'use client';

import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface NovelEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  title?: string;
  onSave?: () => void;
  onAutoSave?: () => void;
  wordCount?: number;
  maxWords?: number;
  editorClass?: string;
}

const NovelEditor: React.FC<NovelEditorProps> = ({
  value,
  onChange,
  placeholder = '开始创作你的故事...',
  title = '章节',
  onSave,
  onAutoSave,
  wordCount = 0,
  maxWords = 1000000,
  editorClass,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
          HTMLAttributes: {
            class: 'font-bold text-2xl md:text-3xl mb-4',
          },
        },
        paragraph: {
          HTMLAttributes: {
            class: 'mb-4',
          },
        },
        bulletList: {
          HTMLAttributes: {
            class: 'list-disc list-inside mb-4',
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: 'list-decimal list-inside mb-4',
          },
        },
        codeBlock: {
          HTMLAttributes: {
            class: 'bg-muted p-3 rounded text-sm font-mono',
          },
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyNodeClass: 'is-editor-empty first:before:content-[attr(data-placeholder)] before:absolute before:top-2 before:left-0 before:text-muted-foreground before:select-none',
      }),
      CharacterCount.configure({
        limit: maxWords,
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: `${editorClass} relative min-h-[500px] prose max-w-none p-4 focus:outline-none`,
      },
    },
  });

  const [titleValue, setTitleValue] = useState(title);

  useEffect(() => {
    setTitleValue(title);
  }, [title]);

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleAutoSave() {
    if (!onAutoSave) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      onAutoSave();
    }, 3000);
  }

  useEffect(() => {
    editor?.commands.setContent(value);
  }, [value, editor]);

  useEffect(() => {
    if (wordCount > 0) {
      scheduleAutoSave();
    }
  }, [wordCount]);

  // Format toolbar buttons
  const formatButton = (
    onClick: () => void,
    children: React.ReactNode,
    tooltip: string,
    className?: string
  ) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      title={tooltip}
      className={`px-2 py-1 ${className}`}
    >
      {children}
    </Button>
  );

  return (
    <div className="w-full">
      {/* Toolbar */}
      {editor && (
        <div className="flex items-center gap-1 p-2 border-b bg-card">
          {formatButton(
            () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
            'H1',
            '标题1'
          )}
          {formatButton(
            () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            'H2',
            '标题2'
          )}
          {formatButton(
            () => editor.chain().focus().toggleBulletList().run(),
            '•',
            '无序列表'
          )}
          {formatButton(
            () => editor.chain().focus().toggleOrderedList().run(),
            '1.',
            '有序列表'
          )}
          {formatButton(
            () => editor.chain().focus().toggleCodeBlock().run(),
            '<>',
            '代码块'
          )}
        </div>
      )}

      {/* Title input */}
      <div className="p-4 border-b bg-card">
        <Input
          value={titleValue}
          onChange={(e) => setTitleValue(e.target.value)}
          placeholder="章节标题..."
          className="text-xl font-bold"
        />
      </div>

      {/* Editor */}
      <div className="bg-background">
        <EditorContent editor={editor} />
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between p-2 border-t bg-card text-sm">
        <div className="text-muted-foreground">
          {editor?.storage.characterCount.characters()} / {maxWords.toLocaleString()} 字
        </div>
        <div className="flex gap-2">
          {onSave && (
            <Button variant="outline" size="sm" onClick={onSave}>
              保存
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default NovelEditor;
