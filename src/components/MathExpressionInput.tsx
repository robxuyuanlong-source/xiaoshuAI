'use client';

import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  applyMathExpressionSuggestion,
  formatMathExpressionPreview,
  getMathExpressionIssue,
  getMathExpressionSuggestions,
  MATH_EXPRESSION_PLACEHOLDER,
  type MathExpressionSuggestion,
} from '@/lib/mathExpressionAssist';
import MarkdownContent from './MarkdownContent';

interface MathExpressionInputProps {
  disabled?: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  unit?: string;
  value: string;
}

function getCursorPosition(input: HTMLInputElement | null, fallback: number) {
  return input?.selectionStart ?? fallback;
}

export default function MathExpressionInput({
  disabled,
  onChange,
  placeholder,
  unit,
  value,
}: MathExpressionInputProps) {
  const inputId = useId();
  const listboxId = `${inputId}-math-suggestions`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cursorPosition, setCursorPosition] = useState(value.length);
  const [isComposing, setIsComposing] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const issue = getMathExpressionIssue(value);
  const preview = value.trim() && !issue ? formatMathExpressionPreview(value) : '';
  const suggestions = useMemo(
    () =>
      isFocused && !disabled && !isComposing
        ? getMathExpressionSuggestions(value, cursorPosition)
        : [],
    [cursorPosition, disabled, isComposing, isFocused, value],
  );
  const showSuggestions = suggestions.length > 0;
  const activeSuggestion = suggestions[Math.min(activeIndex, suggestions.length - 1)];

  function updateCursor() {
    setCursorPosition(getCursorPosition(inputRef.current, value.length));
  }

  function applySuggestion(suggestion: MathExpressionSuggestion) {
    const applied = applyMathExpressionSuggestion(
      value,
      getCursorPosition(inputRef.current, cursorPosition),
      suggestion,
    );

    onChange(applied.value);
    setCursorPosition(applied.cursorPosition);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(applied.cursorPosition, applied.cursorPosition);
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions || event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
    } else if ((event.key === 'Enter' || event.key === 'Tab') && activeSuggestion) {
      event.preventDefault();
      applySuggestion(activeSuggestion);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setIsFocused(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <input
            aria-activedescendant={activeSuggestion ? `${listboxId}-${activeSuggestion.id}` : undefined}
            aria-autocomplete="list"
            aria-controls={showSuggestions ? listboxId : undefined}
            aria-expanded={showSuggestions}
            autoCapitalize="none"
            autoComplete="off"
            className="min-w-0 w-full rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-base outline-none focus:border-[var(--claude-accent)]"
            disabled={disabled}
            inputMode="text"
            onBlur={() => setIsFocused(false)}
            onChange={(event) => {
              onChange(event.target.value);
              setActiveIndex(0);
              setCursorPosition(event.target.selectionStart ?? event.target.value.length);
            }}
            onClick={updateCursor}
            onCompositionEnd={() => {
              setIsComposing(false);
              updateCursor();
            }}
            onCompositionStart={() => setIsComposing(true)}
            onFocus={() => {
              setIsFocused(true);
              updateCursor();
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={updateCursor}
            placeholder={placeholder ?? MATH_EXPRESSION_PLACEHOLDER}
            ref={inputRef}
            role="combobox"
            spellCheck={false}
            type="text"
            value={value}
          />
          {showSuggestions ? (
            <div
              className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-20 overflow-hidden rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-1 shadow-[var(--claude-shadow)]"
              id={listboxId}
              role="listbox"
            >
              {suggestions.map((suggestion, index) => (
                <button
                  aria-selected={suggestion.id === activeSuggestion?.id}
                  className={[
                    'flex w-full items-center justify-between gap-3 rounded-[0.8rem] px-3 py-2 text-left text-sm transition',
                    index === activeIndex
                      ? 'bg-[var(--claude-accent-soft)] text-[var(--claude-text-100)]'
                      : 'text-[var(--claude-text-300)] hover:bg-[var(--claude-bg-100)]',
                  ].join(' ')}
                  id={`${listboxId}-${suggestion.id}`}
                  key={suggestion.id}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    applySuggestion(suggestion);
                  }}
                  role="option"
                  type="button"
                >
                  <span className="font-semibold">{suggestion.label}</span>
                  <span className="text-xs text-[var(--claude-text-500)]">
                    {suggestion.detail}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {unit ? (
          <span className="rounded-full bg-[var(--claude-bg-000)] px-3 py-2 text-sm text-[var(--claude-text-500)]">
            {unit}
          </span>
        ) : null}
      </div>
      <div className="rounded-[0.9rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-3 py-2 text-xs leading-5 text-[var(--claude-text-500)]">
        {issue ? (
          <span>提示：{issue}</span>
        ) : preview ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>预览</span>
            <MarkdownContent content={preview} inline />
          </span>
        ) : (
          <span>输入 s 可联想 sqrt()/sin()，按 Tab 或 Enter 插入，支持 pi、^、分数。</span>
        )}
      </div>
    </div>
  );
}
