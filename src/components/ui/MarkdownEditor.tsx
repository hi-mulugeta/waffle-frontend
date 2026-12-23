import {
  Bold,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  Quote,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { MarkdownContent } from './MarkdownContent';

interface MarkdownEditorProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  error?: string;
}

export function MarkdownEditor({
  id = 'markdown-editor',
  label,
  value,
  onChange,
  placeholder,
  rows = 5,
  maxLength = 1000,
  error,
}: MarkdownEditorProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertWrap = (before: string, after = '', fallback = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallback}${after}`.slice(0, maxLength));
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next.slice(0, maxLength));
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const tools = [
    {
      label: t('markdown.bold'),
      icon: Bold,
      action: () => insertWrap('**', '**', 'bold'),
    },
    {
      label: t('markdown.italic'),
      icon: Italic,
      action: () => insertWrap('*', '*', 'italic'),
    },
    {
      label: t('markdown.heading'),
      icon: Heading2,
      action: () => insertWrap('\n## ', '\n', 'Heading'),
    },
    {
      label: t('markdown.list'),
      icon: List,
      action: () => insertWrap('\n- ', '', 'item'),
    },
    {
      label: t('markdown.quote'),
      icon: Quote,
      action: () => insertWrap('\n> ', '', 'note'),
    },
    {
      label: t('markdown.link'),
      icon: LinkIcon,
      action: () => insertWrap('[', '](https://)', 'link'),
    },
  ];

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="block text-sm font-medium text-textPrimary"
          >
            {label}
          </label>
          <span className="text-xs text-textSecondary tabular-nums">
            {value.length}/{maxLength}
          </span>
        </div>
      )}

      <div
        className={cn(
          'overflow-hidden rounded-md border bg-surface transition-colors',
          error ? 'border-error' : 'border-border focus-within:border-accent'
        )}
      >
        {/* Header tabs + toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surfaceMuted/60 px-2 py-1.5">
          <div className="inline-flex rounded-md bg-surface p-0.5 border border-border/70">
            <button
              type="button"
              onClick={() => setTab('write')}
              className={cn(
                'focus-ring rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                tab === 'write'
                  ? 'bg-accent text-white'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              {t('markdown.write')}
            </button>
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={cn(
                'focus-ring rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                tab === 'preview'
                  ? 'bg-accent text-white'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              {t('markdown.preview')}
            </button>
          </div>

          {tab === 'write' && (
            <div className="flex items-center gap-0.5">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.action}
                    title={tool.label}
                    aria-label={tool.label}
                    className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded text-textSecondary transition-colors hover:bg-surface hover:text-textPrimary"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {tab === 'write' ? (
          <textarea
            ref={textareaRef}
            id={id}
            rows={rows}
            value={value}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full resize-y bg-surface px-4 py-3 text-sm text-textPrimary placeholder:text-textSecondary/70 focus:outline-none"
          />
        ) : (
          <div className="min-h-[120px] px-4 py-3">
            {value.trim() ? (
              <MarkdownContent content={value} />
            ) : (
              <p className="text-sm italic text-textSecondary">
                {t('markdown.empty_preview')}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-textSecondary">
        {error ? <span className="text-error">{error}</span> : t('markdown.helper')}
      </p>
    </div>
  );
}
