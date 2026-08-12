import { createId } from './createId';
import { getAttachmentValidationError } from './attachmentPolicy';

const MAX_DOCUMENT_CHARACTERS = 18000;
const SUPPORTED_WORD_TYPES = new Set([
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export type ProcessedAttachmentType = 'image' | 'pdf' | 'word' | 'unknown';
export type ProcessedAttachmentStatus = 'ready' | 'empty' | 'unsupported' | 'error';
export type ProcessedAttachmentErrorCode =
  | 'unsupported_format'
  | 'read_failed'
  | 'empty_text';

export interface ProcessedAttachmentError {
  code: ProcessedAttachmentErrorCode;
  message: string;
}

export interface ProcessedAttachment {
  error: ProcessedAttachmentError | null;
  id: string;
  imageDataUrl: string | null;
  mimeType: string | null;
  name: string;
  parsedText: string | null;
  preview: string | null;
  status: ProcessedAttachmentStatus;
  type: ProcessedAttachmentType;
  wasTruncated: boolean;
}

function normalizeText(value: string) {
  return value.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

function truncateText(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return {
      value,
      wasTruncated: false,
    };
  }

  return {
    value: `${value.slice(0, maxLength).trim()}\n\n[内容过长，已截断]`,
    wasTruncated: true,
  };
}

function fileExtension(name: string) {
  const index = name.lastIndexOf('.');
  return index === -1 ? '' : name.slice(index).toLowerCase();
}

function isImageFile(file: File) {
  return file.type.startsWith('image/');
}

function isPdfFile(file: File) {
  return file.type === 'application/pdf' || fileExtension(file.name) === '.pdf';
}

function isWordFile(file: File) {
  return SUPPORTED_WORD_TYPES.has(file.type) ||
    fileExtension(file.name) === '.doc' ||
    fileExtension(file.name) === '.docx';
}

async function extractPdfText(file: File) {
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  try {
    const result = await parser.getText();
    return normalizeText(result.text);
  } finally {
    await parser.destroy();
  }
}

async function extractWordText(file: File) {
  const { default: WordExtractor } = await import('word-extractor');
  const extractor = new WordExtractor();
  const document = await extractor.extract(Buffer.from(await file.arrayBuffer()));

  return normalizeText([
    document.getHeaders({ includeFooters: false }),
    document.getBody(),
    document.getFootnotes(),
    document.getEndnotes(),
    document.getFooters(),
  ].filter(Boolean).join('\n\n'));
}

function bufferToDataUrl(buffer: Buffer, mimeType: string) {
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

export interface ProcessedAttachmentPayload {
  attachmentSummary: string;
  attachments: ProcessedAttachment[];
  imageDataUrls: string[];
  textSections: string[];
}

export class AttachmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AttachmentValidationError';
  }
}

function getAttachmentType(file: File): ProcessedAttachmentType {
  if (isImageFile(file)) {
    return 'image';
  }

  if (isPdfFile(file)) {
    return 'pdf';
  }

  if (isWordFile(file)) {
    return 'word';
  }

  return 'unknown';
}

function createBaseAttachment(file: File): ProcessedAttachment {
  return {
    error: null,
    id: createId(),
    imageDataUrl: null,
    mimeType: file.type || null,
    name: file.name,
    parsedText: null,
    preview: null,
    status: 'ready',
    type: getAttachmentType(file),
    wasTruncated: false,
  };
}

function formatTextSection(attachment: ProcessedAttachment) {
  if (attachment.status === 'unsupported' || attachment.status === 'error') {
    return attachment.error?.message ?? `附件《${attachment.name}》处理失败。`;
  }

  if (attachment.type === 'image') {
    return null;
  }

  if (!attachment.parsedText) {
    return `附件《${attachment.name}》未提取到可读文本。`;
  }

  return `附件《${attachment.name}》内容：\n${attachment.parsedText}`;
}

function formatAttachmentSummaryItem(attachment: ProcessedAttachment) {
  const base = `- ${attachment.name}（${attachment.type}）`;

  if (attachment.status === 'unsupported') {
    return `${base}：格式暂不支持自动解析`;
  }

  if (attachment.status === 'error') {
    return `${base}：读取失败`;
  }

  if (attachment.type === 'image') {
    return `${base}：已作为图片输入模型`;
  }

  if (attachment.status === 'empty') {
    return `${base}：未提取到可读文本`;
  }

  return attachment.wasTruncated
    ? `${base}：已提取文本（内容过长已截断）`
    : `${base}：已提取文本`;
}

export async function processAttachments(files: File[]) {
  const validationError = getAttachmentValidationError(files);
  if (validationError) throw new AttachmentValidationError(validationError);

  const payload: ProcessedAttachmentPayload = {
    attachmentSummary: '',
    attachments: [],
    imageDataUrls: [],
    textSections: [],
  };

  for (const file of files) {
    const attachment = createBaseAttachment(file);

    try {
      if (isImageFile(file)) {
        attachment.imageDataUrl = bufferToDataUrl(
          Buffer.from(await file.arrayBuffer()),
          file.type || 'image/png',
        );
        payload.imageDataUrls.push(attachment.imageDataUrl);
      } else if (isPdfFile(file) || isWordFile(file)) {
        const rawText = isPdfFile(file)
          ? await extractPdfText(file)
          : await extractWordText(file);
        const truncated = truncateText(rawText, MAX_DOCUMENT_CHARACTERS);

        attachment.parsedText = truncated.value || null;
        attachment.preview = truncated.value.slice(0, 240) || null;
        attachment.wasTruncated = truncated.wasTruncated;

        if (!attachment.parsedText) {
          attachment.error = {
            code: 'empty_text',
            message: `附件《${file.name}》未提取到可读文本。`,
          };
          attachment.status = 'empty';
        }
      } else {
        attachment.error = {
          code: 'unsupported_format',
          message:
            `附件《${file.name}》当前格式暂不支持自动解析，请改传图片、PDF、.doc 或 .docx 文件。`,
        };
        attachment.status = 'unsupported';
      }
    } catch {
      attachment.error = {
        code: 'read_failed',
        message:
          `附件《${file.name}》读取失败，请确认文件未损坏，或尝试另存为图片、PDF、.doc、.docx 后重试。`,
      };
      attachment.parsedText = null;
      attachment.preview = null;
      attachment.status = 'error';
    }

    payload.attachments.push(attachment);

    const textSection = formatTextSection(attachment);
    if (textSection) {
      payload.textSections.push(textSection);
    }
  }

  payload.attachmentSummary = payload.attachments
    .map(formatAttachmentSummaryItem)
    .join('\n');

  return payload;
}
