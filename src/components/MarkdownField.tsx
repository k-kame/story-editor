import React, { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';

interface MarkdownFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  minHeightClass?: string;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-rose-700"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split('\n');
  const nodes: React.ReactNode[] = [];
  let listItems: Array<{ indent: number; ordered: boolean; text: string }> = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? 'ol' : 'ul';
    nodes.push(
      <Tag
        key={key++}
        className={`my-1 space-y-0.5 ${isOrdered ? 'list-decimal pl-5' : 'list-disc pl-5'}`}
      >
        {listItems.map((item, idx) => (
          <li
            key={idx}
            style={{ marginLeft: `${Math.min(item.indent, 6) * 8}px` }}
            className="text-sm text-slate-800 leading-relaxed"
          >
            {renderInlineMarkdown(item.text)}
          </li>
        ))}
      </Tag>,
    );
    listItems = [];
  };

  for (const line of lines) {
    const bulletMatch = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList();
      listItems.push({
        indent: Math.floor(bulletMatch[1].length / 2),
        ordered: false,
        text: bulletMatch[2],
      });
      continue;
    }

    const orderedMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList();
      listItems.push({
        indent: Math.floor(orderedMatch[1].length / 2),
        ordered: true,
        text: orderedMatch[2],
      });
      continue;
    }

    flushList();

    if (/^---+$/.test(line.trim())) {
      nodes.push(<hr key={key++} className="my-2 border-slate-200" />);
    } else if (line.startsWith('### ')) {
      nodes.push(
        <h4 key={key++} className="mt-2 mb-1 text-xs font-bold text-slate-800">
          {renderInlineMarkdown(line.slice(4))}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h3 key={key++} className="mt-2 mb-1 text-sm font-bold text-slate-900">
          {renderInlineMarkdown(line.slice(3))}
        </h3>,
      );
    } else if (line.startsWith('# ')) {
      nodes.push(
        <h2 key={key++} className="mt-2 mb-1 text-base font-bold text-slate-900">
          {renderInlineMarkdown(line.slice(2))}
        </h2>,
      );
    } else if (line.trim() === '') {
      nodes.push(<div key={key++} className="h-2" />);
    } else {
      nodes.push(
        <p key={key++} className="text-sm text-slate-800 leading-relaxed">
          {renderInlineMarkdown(line)}
        </p>,
      );
    }
  }

  flushList();
  return nodes;
}

export const MarkdownField: React.FC<MarkdownFieldProps> = ({
  value,
  onChange,
  placeholder,
  rows = 3,
  minHeightClass = 'min-h-16',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.selectionStart = el.value.length;
      el.selectionEnd = el.value.length;
    }
  }, [isEditing]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [isEditing, value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
      e.preventDefault();
      setIsEditing(false);
      return;
    }

    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (e.key === 'Tab' && start === end) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lineEndIdx = value.indexOf('\n', start);
      const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
      const currentLine = value.slice(lineStart, lineEnd);

      if (/^\s*[-*]\s*/.test(currentLine)) {
        e.preventDefault();
        if (e.shiftKey) {
          if (currentLine.startsWith('  ')) {
            const next = value.slice(0, lineStart) + currentLine.slice(2) + value.slice(lineEnd);
            onChange(next);
            requestAnimationFrame(() => {
              el.selectionStart = Math.max(lineStart, start - 2);
              el.selectionEnd = Math.max(lineStart, start - 2);
            });
          }
        } else {
          const next = value.slice(0, lineStart) + '  ' + currentLine + value.slice(lineEnd);
          onChange(next);
          requestAnimationFrame(() => {
            el.selectionStart = start + 2;
            el.selectionEnd = start + 2;
          });
        }
      }
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && start === end) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLineBeforeCursor = value.slice(lineStart, start);

      const emptyBulletMatch = currentLineBeforeCursor.match(/^(\s*)([-*])\s*$/);
      if (emptyBulletMatch) {
        // Exit bullet list on empty bullet line
        e.preventDefault();
        const next = value.slice(0, lineStart) + value.slice(start);
        onChange(next);
        requestAnimationFrame(() => {
          el.selectionStart = lineStart;
          el.selectionEnd = lineStart;
        });
        return;
      }

      const bulletMatch = currentLineBeforeCursor.match(/^(\s*)([-*])\s+.+/);
      if (bulletMatch) {
        e.preventDefault();
        const prefix = `\n${bulletMatch[1]}${bulletMatch[2]} `;
        const next = value.slice(0, start) + prefix + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          const nextPos = start + prefix.length;
          el.selectionStart = nextPos;
          el.selectionEnd = nextPos;
        });
      }
    }
  };

  if (isEditing) {
    return (
      <div>
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => setIsEditing(false)}
          placeholder={placeholder}
          className={`w-full resize-none overflow-hidden rounded-lg border border-indigo-400 bg-white px-3 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-200 ${minHeightClass}`}
        />
        <p className="mt-1 text-[10px] text-slate-400">
          Markdown 対応（`- ` でリスト継続 / Esc またはフォーカス外れでプレビュー表示）
        </p>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      title="ダブルクリックで編集"
      className={`group relative cursor-text rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 transition hover:border-indigo-300 hover:bg-white ${minHeightClass}`}
    >
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="編集"
        className="absolute top-1.5 right-1.5 rounded p-1 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-indigo-600 group-hover:opacity-100"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      {value.trim() ? (
        <div className="pr-5">{renderMarkdownBlocks(value)}</div>
      ) : (
        <p className="pr-5 text-xs text-slate-400">
          {placeholder || 'ダブルクリックで入力...'}
        </p>
      )}
    </div>
  );
};
