const HTML_TAG_REGEX = /<[^>]*>/g;
const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') {
    return '';
  }
  const stripped = input
    .replace(HTML_TAG_REGEX, '')
    .replace(CONTROL_CHAR_REGEX, '')
    .replace(/javascript:/gi, '')
    .trim();
  if (stripped.length > maxLength) {
    return stripped.slice(0, maxLength);
  }
  return stripped;
}

export function sanitizeSearchQuery(input: unknown): string {
  return sanitizeText(input, 120);
}

export function normalizeForDuplicateCheck(text: string): string {
  return sanitizeText(text, 1000)
    .toLowerCase()
    .replace(/[\s\u0964\u0965.,?!:;'"()\[\]{}\-—–_]+/g, '');
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

const BENGALI_ZERO_CODE = 0x09e6;

export function parsePositiveIntegerInput(raw: string, maxLimit = 500): number | null {
  if (typeof raw !== 'string') return null;
  let normalized = '';
  const limit = Math.min(raw.length, 16);
  for (let i = 0; i < limit; i += 1) {
    const code = raw.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      normalized += raw[i];
    } else if (code >= BENGALI_ZERO_CODE && code <= BENGALI_ZERO_CODE + 9) {
      normalized += String(code - BENGALI_ZERO_CODE);
    }
  }
  if (!normalized) return null;
  const parsed = Number.parseInt(normalized, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return null;
  return Math.min(maxLimit, parsed);
}

export function sanitizePdfFilename(rawName: string, maxLength = 96): string {
  const cleaned = sanitizeText(rawName, 180)
    .replace(/[\\/:*?"<>|\u0000-\u001F\u007F]/g, ' ')
    .replace(/\.{2,}/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');

  const safeBase = cleaned.slice(0, maxLength).replace(/[-.]+$/g, '') || 'মডেল-টেস্ট';
  return `${safeBase}.pdf`;
}

