export const MAX_ATTACHMENT_COUNT = 4;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENT_TOTAL_BYTES = 25 * 1024 * 1024;

export interface AttachmentFileInfo {
  name: string;
  size: number;
}

export function getAttachmentValidationError(files: AttachmentFileInfo[]) {
  if (files.length > MAX_ATTACHMENT_COUNT) {
    return `一次最多上传 ${MAX_ATTACHMENT_COUNT} 个附件。`;
  }
  const oversized = files.find((file) => file.size > MAX_ATTACHMENT_BYTES);
  if (oversized) return `附件《${oversized.name}》超过 10 MB，请压缩后重试。`;
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > MAX_ATTACHMENT_TOTAL_BYTES) return '附件总大小不能超过 25 MB。';
  return null;
}
