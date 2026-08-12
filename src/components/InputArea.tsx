'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import TeachingModePicker from './TeachingModePicker';
import type { ChatTeachingMode } from '@/lib/chatTeachingMode';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { getStudentTutorWorkspaceConfig } from '@/lib/studentTutorWorkspace';
import {
  getAttachmentValidationError,
  MAX_ATTACHMENT_COUNT,
} from '@/lib/attachmentPolicy';


interface InputAreaProps {
  contentWidthClass?: string;
  disabled?: boolean;
  onSend: (message: string, attachments?: File[]) => void;
  studentTheme?: StudentAgeTheme;
  onTeachingModeChange: (mode: ChatTeachingMode) => void;
  teachingMode: ChatTeachingMode;
}

export default function InputArea({
  contentWidthClass = 'max-w-4xl',
  disabled,
  onSend,
  studentTheme,
  onTeachingModeChange,
  teachingMode,
}: InputAreaProps) {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const studentWorkspaceConfig = studentTheme
    ? getStudentTutorWorkspaceConfig(studentTheme)
    : null;
  const footerHints = studentWorkspaceConfig?.footerHints ?? [
    'Enter 发送',
    'Shift + Enter 换行',
    '支持上传图片、PDF、Word',
    '支持显式教学模式切换',
    '支持持续追问与深入拆解',
  ];

  function resizeTextarea() {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 220)}px`;
  }

  function sendCurrentMessage() {
    const value = input.trim();
    if ((!value && attachments.length === 0) || disabled) {
      return;
    }

    onSend(value, attachments);
    setInput('');
    setAttachments([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function removeAttachment(targetFile: File) {
    setAttachments((current) =>
      current.filter(
        (file) => !(file.name === targetFile.name && file.size === targetFile.size),
      ),
    );
  }

  return (
    <form
      className="studio-composer-shell border-t border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 pb-5 pt-4 sm:px-6 lg:px-8"
      onSubmit={(event) => {
        event.preventDefault();
        sendCurrentMessage();
      }}
    >
      <div className={`studio-composer-card claude-card mx-auto w-full ${contentWidthClass} rounded-[1.75rem] p-3`}>
        {studentWorkspaceConfig?.showTeachingModePicker ?? true ? (
          <div className="mb-3 px-3 pt-1">
            <TeachingModePicker
              disabled={disabled}
              onChange={onTeachingModeChange}
              value={teachingMode}
            />
          </div>
        ) : null}
        {attachments.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2 px-3 pt-1">
            {attachments.map((file) => (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] px-3 py-1.5 text-xs text-[var(--claude-text-300)]"
                key={`${file.name}-${file.size}`}
              >
                <span className="max-w-[220px] truncate">{file.name}</span>
                <button
                  aria-label={`移除${file.name}`}
                  className="text-[var(--claude-text-500)]"
                  onClick={() => removeAttachment(file)}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
        <div className="flex gap-3">
          <div className="flex items-end">
            <input
              accept="image/*,.pdf,.doc,.docx"
              className="hidden"
              multiple
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length === 0) {
                  return;
                }

                setAttachments((current) => {
                  const merged = [...current];

                  for (const file of files) {
                    if (
                      merged.some(
                        (item) => item.name === file.name && item.size === file.size,
                      )
                    ) {
                      continue;
                    }

                    merged.push(file);
                  }
                  const validationError = getAttachmentValidationError(merged);
                  setAttachmentError(validationError ?? '');
                  return validationError ? current : merged;
                });

                event.target.value = '';
              }}
              ref={fileInputRef}
              type="file"
            />
            <button
              aria-label="上传图片、PDF 或 Word"
              className="claude-button-secondary flex h-12 w-12 items-center justify-center rounded-[1rem] text-xl disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled || attachments.length >= MAX_ATTACHMENT_COUNT}
              onClick={openFilePicker}
              type="button"
            >
              +
            </button>
          </div>
          <textarea
            className="min-h-[64px] flex-1 resize-none bg-transparent px-3 py-2 text-[17px] leading-8 text-[var(--claude-text-100)] outline-none"
            disabled={disabled}
            onChange={(event) => {
              setInput(event.target.value);
              resizeTextarea();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                sendCurrentMessage();
              }
            }}
            placeholder={
              studentWorkspaceConfig?.inputPlaceholder ??
              '输入你的问题，例如：请帮我理解牛顿迭代法。'
            }
            ref={textareaRef}
            rows={1}
            value={input}
          />
          <button
            className="claude-button-primary self-end rounded-[1.2rem] px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled || (!input.trim() && attachments.length === 0)}
            type="submit"
          >
            {disabled ? '生成中...' : '发送'}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 px-3 pb-1 text-xs text-[var(--claude-text-500)]">
          {footerHints.map((hint) => (
            <span key={hint}>{hint}</span>
          ))}
        </div>
        {attachmentError ? <p className="px-3 pb-1 text-xs text-[var(--claude-danger)]" role="alert">{attachmentError}</p> : null}
        <p className="px-3 pb-1 text-xs leading-5 text-[var(--claude-text-500)]">
          附件会发送至管理员配置的第三方 AI 模型服务，单个不超过 10 MB。AI 输出仅供学习，重要结论请自行核验。
          <Link className="ml-1 underline" href="/privacy">查看隐私说明</Link>
        </p>
      </div>
    </form>
  );
}
