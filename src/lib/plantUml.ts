import { deflateRawSync } from 'node:zlib';
function encode6bit(value: number) {
  if (value < 10) {
    return String.fromCharCode(48 + value);
  }

  if (value < 36) {
    return String.fromCharCode(65 + value - 10);
  }

  if (value < 62) {
    return String.fromCharCode(97 + value - 36);
  }

  return value === 62 ? '-' : '_';
}

function append3bytes(byte1: number, byte2: number, byte3: number) {
  const chunk1 = byte1 >> 2;
  const chunk2 = ((byte1 & 0x3) << 4) | (byte2 >> 4);
  const chunk3 = ((byte2 & 0xf) << 2) | (byte3 >> 6);
  const chunk4 = byte3 & 0x3f;

  return [
    encode6bit(chunk1 & 0x3f),
    encode6bit(chunk2 & 0x3f),
    encode6bit(chunk3 & 0x3f),
    encode6bit(chunk4 & 0x3f),
  ].join('');
}

export function encodePlantUml(code: string) {
  const buffer = deflateRawSync(Buffer.from(code, 'utf8'));
  let encoded = '';

  for (let index = 0; index < buffer.length; index += 3) {
    encoded += append3bytes(
      buffer[index] ?? 0,
      buffer[index + 1] ?? 0,
      buffer[index + 2] ?? 0,
    );
  }

  return encoded;
}

export function buildPlantUmlUrl(code: string, format: 'svg' | 'png' = 'svg') {
  const encoded = encodePlantUml(code);
  return `https://www.plantuml.com/plantuml/${format}/${encoded}`;
}
