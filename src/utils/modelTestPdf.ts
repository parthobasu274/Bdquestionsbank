import { jsPDF } from 'jspdf';
import { BRAND_CONFIG, getBrandCreditLine } from '../config/branding';
import { QuestionRecord } from '../types/questionBank';
import { toBengaliNumber } from './bengaliDigits';
import { sanitizePdfFilename, sanitizeText } from './sanitize';

export interface ModelTestPdfOptions {
  questions: QuestionRecord[];
  customHeaderLine?: string;
  testHeading?: string;
  subjectLabel: string;
  chapterLabel: string;
  chapterFilenamePart: string;
  topicLabel: string;
  examFilterLabel?: string;
  durationMinutes: number;
  negativeMarking: boolean;
  includeAnswerKey?: boolean;
}

export interface ModelTestPdfResult {
  filename: string;
  pageCount: number;
  questionCount: number;
}

const PAGE_W = 1400;
const PAGE_H = 1980;
const RENDER_SCALE = 1.25;
const MARGIN_X = 90;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_LINE_Y = 1882;
const SAFE_BOTTOM_Y = 1844;
const MAX_PDF_PAGES = 80;

const FONT_BOOK =
  "'Kalpurush', 'Noto Serif Bengali', 'Tiro Bangla', 'SolaimanLipi', 'Noto Sans Bengali', Georgia, serif";
const FONT_BODY = FONT_BOOK;
const FONT_DISPLAY = FONT_BOOK;

const BENGALI_PROBE_TEXT =
  'অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহক্ষজ্ঞ্র্যন্ত০১২৩৪৫৬৭৮৯';

async function waitForFontsSafe(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.race([
    Promise.allSettled([
      document.fonts.ready,
      document.fonts.load('400 26px "Noto Serif Bengali"', BENGALI_PROBE_TEXT),
      document.fonts.load('500 26px "Noto Serif Bengali"', BENGALI_PROBE_TEXT),
      document.fonts.load('600 26px "Noto Serif Bengali"', BENGALI_PROBE_TEXT),
      document.fonts.load('700 26px "Noto Serif Bengali"', BENGALI_PROBE_TEXT),
      document.fonts.load('400 32px "Tiro Bangla"', BENGALI_PROBE_TEXT),
    ]),
    new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
  ]);
}

async function loadOptionalCustomLogo(url: string): Promise<HTMLImageElement | null> {
  const cleanUrl = url.trim();
  if (!cleanUrl || typeof Image === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 2000);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = cleanUrl;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPlaceholderLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  const radius = size * 0.22;
  ctx.fillStyle = '#065F46';
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.fill();

  // Open book emblem inside crest
  const pad = size * 0.22;
  const midX = x + size / 2;
  const topY = y + pad;
  const botY = y + size - pad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, size * 0.065);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(x + pad, topY + 2);
  ctx.lineTo(midX - 2, topY + 2);
  ctx.lineTo(midX, topY + 5);
  ctx.lineTo(midX + 2, topY + 2);
  ctx.lineTo(x + size - pad, topY + 2);
  ctx.lineTo(x + size - pad, botY);
  ctx.quadraticCurveTo(midX + (size * 0.14), botY - 4, midX, botY);
  ctx.quadraticCurveTo(midX - (size * 0.14), botY - 4, x + pad, botY);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(midX, topY + 5);
  ctx.lineTo(midX, botY);
  ctx.stroke();

  // Gold accent dot
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(x + size * 0.67, y + size * 0.4, size * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function splitGraphemesSafe(word: string): string[] {
  try {
    const SegmenterCtor = (Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: 'grapheme' }
      ) => { segment: (s: string) => Iterable<{ segment: string }> };
    }).Segmenter;
    if (SegmenterCtor) {
      const segmenter = new SegmenterCtor('bn', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(word), (item) => item.segment);
    }
  } catch {
    // Fallback below
  }
  return Array.from(word);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 120
): string[] {
  const clean = text.replace(/\r\n/g, '\n');
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (let p = 0; p < paragraphs.length; p += 1) {
    if (lines.length >= maxLines) break;
    const para = paragraphs[p].trim();
    if (!para) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (let w = 0; w < words.length; w += 1) {
      if (lines.length >= maxLines) break;
      const word = words[w];
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        if (ctx.measureText(word).width <= maxWidth) {
          currentLine = word;
        } else {
          // Safely break an extra-long unbroken token by grapheme clusters
          const clusters = splitGraphemesSafe(word);
          let chunk = '';
          for (let c = 0; c < clusters.length; c += 1) {
            const nextChunk = chunk + clusters[c];
            if (ctx.measureText(nextChunk).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = clusters[c];
              if (lines.length >= maxLines) break;
            } else {
              chunk = nextChunk;
            }
          }
          currentLine = chunk;
        }
      }
    }

    if (currentLine && lines.length < maxLines) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

function drawWatermark(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(PAGE_W / 2, PAGE_H / 2);
  ctx.rotate((-32 * Math.PI) / 180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(6, 95, 70, 0.055)';
  ctx.font = `700 84px ${FONT_BODY}`;
  ctx.fillText(BRAND_CONFIG.watermarkText, 0, 0);

  const domain = BRAND_CONFIG.displayDomain.trim();
  if (domain) {
    ctx.fillStyle = 'rgba(6, 95, 70, 0.045)';
    ctx.font = `600 30px ${FONT_BODY}`;
    ctx.fillText(domain, 0, 68);
  }
  ctx.restore();
}

function createFreshPageCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PAGE_W * RENDER_SCALE);
  canvas.height = Math.round(PAGE_H * RENDER_SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ক্যানভাস তৈরি করা যায়নি।');
  }
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  drawWatermark(ctx);
  return { canvas, ctx };
}

function drawRunningHeader(
  ctx: CanvasRenderingContext2D,
  customHeaderLine: string,
  testHeading: string
) {
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.font = `600 21px ${FONT_BODY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const leftLabel = customHeaderLine
    ? `${customHeaderLine} · ${testHeading}`
    : testHeading;
  const safeLeftLabel = splitGraphemesSafe(leftLabel).slice(0, 68).join('');
  ctx.fillText(safeLeftLabel, MARGIN_X, 54);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#065F46';
  ctx.fillText(BRAND_CONFIG.name, PAGE_W - MARGIN_X, 54);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 92);
  ctx.lineTo(PAGE_W - MARGIN_X, 92);
  ctx.stroke();
  ctx.restore();
}

function drawPageFooter(
  ctx: CanvasRenderingContext2D,
  pageNumber: number,
  totalPages: number
) {
  ctx.save();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, FOOTER_LINE_Y);
  ctx.lineTo(PAGE_W - MARGIN_X, FOOTER_LINE_Y);
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.font = `600 20px ${FONT_BODY}`;
  ctx.fillStyle = '#065F46';
  ctx.textAlign = 'left';
  ctx.fillText(getBrandCreditLine(), MARGIN_X, FOOTER_LINE_Y + 18);

  ctx.fillStyle = '#475569';
  ctx.textAlign = 'right';
  ctx.fillText(
    `পৃষ্ঠা ${toBengaliNumber(pageNumber)} / ${toBengaliNumber(totalPages)}`,
    PAGE_W - MARGIN_X,
    FOOTER_LINE_Y + 18
  );
  ctx.restore();
}

interface MeasuredQuestionBlock {
  stemLines: string[];
  twoColumnOptions: boolean;
  optionLinesList: string[][];
  totalHeight: number;
}

const STEM_FONT = `600 25px ${FONT_BODY}`;
const STEM_LINE_H = 40;
const OPT_FONT = `400 23px ${FONT_BODY}`;
const OPT_LINE_H = 37;

function measureQuestionBlock(
  ctx: CanvasRenderingContext2D,
  q: QuestionRecord,
  serial: number
): MeasuredQuestionBlock {
  ctx.font = STEM_FONT;
  const stemText = `${toBengaliNumber(serial)}. ${sanitizeText(q.question_text, 1500)}`;
  const stemLines = wrapTextLines(ctx, stemText, CONTENT_W, 30);

  ctx.font = OPT_FONT;
  const optionTexts = q.options.map(
    (opt) => `(${opt.key}) ${sanitizeText(opt.text, 500)}`
  );

  const halfColW = (CONTENT_W - 44) / 2;
  const fitsTwoCol = optionTexts.every(
    (txt) => !txt.includes('\n') && ctx.measureText(txt).width <= halfColW - 12
  );

  if (fitsTwoCol && optionTexts.length <= 4) {
    const optionLinesList = optionTexts.map((txt) => [txt]);
    const rows = Math.ceil(optionTexts.length / 2);
    const totalHeight =
      stemLines.length * STEM_LINE_H + 10 + rows * (OPT_LINE_H + 6) + 22;
    return {
      stemLines,
      twoColumnOptions: true,
      optionLinesList,
      totalHeight,
    };
  }

  const optionLinesList = optionTexts.map((txt) =>
    wrapTextLines(ctx, txt, CONTENT_W - 26, 15)
  );
  const optTotalLines = optionLinesList.reduce((acc, l) => acc + l.length, 0);
  const totalHeight =
    stemLines.length * STEM_LINE_H +
    10 +
    optTotalLines * OPT_LINE_H +
    optionLinesList.length * 6 +
    22;

  return {
    stemLines,
    twoColumnOptions: false,
    optionLinesList,
    totalHeight,
  };
}

export async function generateModelTestPdf(
  rawOptions: ModelTestPdfOptions
): Promise<ModelTestPdfResult> {
  if (!rawOptions.questions || rawOptions.questions.length === 0) {
    throw new Error('পিডিএফ তৈরির জন্য কমপক্ষে একটি প্রশ্ন প্রয়োজন।');
  }

  await waitForFontsSafe();
  const customLogoImg = await loadOptionalCustomLogo(BRAND_CONFIG.customLogoUrl);

  const customHeaderLine = sanitizeText(rawOptions.customHeaderLine ?? '', 110);
  const testHeading =
    sanitizeText(rawOptions.testHeading ?? '', 100) ||
    BRAND_CONFIG.defaultModelTestTitle;
  const subjectLabel = sanitizeText(rawOptions.subjectLabel, 120) || 'সব বিষয় মিলিয়ে';
  const chapterLabel = sanitizeText(rawOptions.chapterLabel, 140) || 'সকল অধ্যায়';
  const topicLabel = sanitizeText(rawOptions.topicLabel, 140) || 'সকল টপিক';
  const examFilterLabel = sanitizeText(rawOptions.examFilterLabel ?? '', 120);
  const durationLabel =
    rawOptions.durationMinutes > 0
      ? `${toBengaliNumber(rawOptions.durationMinutes)} মিনিট`
      : 'সময়সীমাহীন';
  const totalMarks = rawOptions.questions.length;
  const negativeLabel = rawOptions.negativeMarking
    ? 'প্রতি ভুল উত্তরে ০.৫০ নম্বর কাটা'
    : 'নেই (০.০০)';

  const pages: Array<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> =
    [];

  const startNewPage = () => {
    if (pages.length >= MAX_PDF_PAGES) {
      return null;
    }
    const page = createFreshPageCanvas();
    pages.push(page);
    if (pages.length > 1) {
      drawRunningHeader(page.ctx, customHeaderLine, testHeading);
    }
    return page;
  };

  let currentPage = startNewPage();
  if (!currentPage) {
    throw new Error('পিডিএফ পৃষ্ঠা তৈরি করা যায়নি।');
  }

  let cursorY = 74;
  {
    const { ctx } = currentPage;
    // Top Brand Header Bar
    const logoSize = 54;
    if (customLogoImg) {
      ctx.drawImage(customLogoImg, MARGIN_X, cursorY, logoSize, logoSize);
    } else {
      drawPlaceholderLogo(ctx, MARGIN_X, cursorY, logoSize);
    }

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#065F46';
    ctx.font = `700 26px ${FONT_BODY}`;
    ctx.fillText(BRAND_CONFIG.name, MARGIN_X + logoSize + 16, cursorY + 2);

    ctx.fillStyle = '#64748B';
    ctx.font = `500 18px ${FONT_BODY}`;
    ctx.fillText(
      BRAND_CONFIG.displayDomain || BRAND_CONFIG.tagline,
      MARGIN_X + logoSize + 16,
      cursorY + 32
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    ctx.font = `500 20px ${FONT_BODY}`;
    const todayStr = new Date().toLocaleDateString('bn-BD');
    ctx.fillText(`তারিখ: ${todayStr}`, PAGE_W - MARGIN_X, cursorY + 14);

    cursorY += logoSize + 24;

    // Divider below brand row
    ctx.strokeStyle = '#D1DCD6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, cursorY);
    ctx.lineTo(PAGE_W - MARGIN_X, cursorY);
    ctx.stroke();

    cursorY += 24;

    // Optional Custom Header Line (Coaching / Personal Name)
    if (customHeaderLine) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = `600 26px ${FONT_BODY}`;
      const headerLines = wrapTextLines(ctx, customHeaderLine, CONTENT_W - 60, 2);
      for (const hLine of headerLines) {
        ctx.fillText(hLine, PAGE_W / 2, cursorY);
        cursorY += 34;
      }
      cursorY += 4;
    }

    // Main Model Test Heading
    ctx.textAlign = 'center';
    ctx.fillStyle = '#065F46';
    ctx.font = `700 44px ${FONT_DISPLAY}`;
    const titleLines = wrapTextLines(ctx, testHeading, CONTENT_W - 40, 2);
    for (const tLine of titleLines) {
      ctx.fillText(tLine, PAGE_W / 2, cursorY);
      cursorY += 54;
    }
    cursorY += 12;

    // Exam Summary Box
    const summaryRows: Array<[string, string]> = [
      ['বিষয়', subjectLabel],
      ['অধ্যায়', chapterLabel],
      ['টপিক', topicLabel],
      ['সময়', durationLabel],
      ['পূর্ণমান', `${toBengaliNumber(totalMarks)} (${toBengaliNumber(totalMarks)}টি প্রশ্ন × ১)`],
      ['নেগেটিভ মার্কিং', negativeLabel],
    ];
    if (examFilterLabel) {
      summaryRows.push(['পরীক্ষার ফিল্টার', examFilterLabel]);
    }

    ctx.font = `500 21px ${FONT_BODY}`;
    const colBoxW = (CONTENT_W - 56) / 2;
    const preparedRows: Array<{ label: string; lines: string[]; height: number }> =
      summaryRows.map(([k, v]) => {
        const text = `${k}: ${v}`;
        const lines = wrapTextLines(ctx, text, colBoxW - 10, 2);
        return { label: k, lines, height: lines.length * 29 + 6 };
      });

    let boxBodyH = 0;
    for (let i = 0; i < preparedRows.length; i += 2) {
      const leftH = preparedRows[i].height;
      const rightH = preparedRows[i + 1]?.height ?? 0;
      boxBodyH += Math.max(leftH, rightH);
    }

    const boxHeight = boxBodyH + 34;
    ctx.fillStyle = '#F4F7F5';
    ctx.strokeStyle = '#C7D8CF';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, MARGIN_X, cursorY, CONTENT_W, boxHeight, 12);
    ctx.fill();
    ctx.stroke();

    let rowY = cursorY + 18;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < preparedRows.length; i += 2) {
      const leftItem = preparedRows[i];
      const rightItem = preparedRows[i + 1];

      ctx.fillStyle = '#1E293B';
      ctx.font = `500 21px ${FONT_BODY}`;
      leftItem.lines.forEach((ln, idx) => {
        ctx.fillText(ln, MARGIN_X + 22, rowY + idx * 29);
      });

      if (rightItem) {
        rightItem.lines.forEach((ln, idx) => {
          ctx.fillText(ln, MARGIN_X + 28 + colBoxW + 16, rowY + idx * 29);
        });
      }

      rowY += Math.max(leftItem.height, rightItem?.height ?? 0);
    }

    cursorY += boxHeight + 34;
  }

  // Render Questions
  const pageContentStartY = 122;
  for (let i = 0; i < rawOptions.questions.length; i += 1) {
    const q = rawOptions.questions[i];
    const measured = measureQuestionBlock(currentPage.ctx, q, i + 1);

    if (
      cursorY + measured.totalHeight > SAFE_BOTTOM_Y &&
      cursorY > pageContentStartY + 20
    ) {
      const nextPage = startNewPage();
      if (!nextPage) break;
      currentPage = nextPage;
      cursorY = pageContentStartY;
    }

    const { ctx } = currentPage;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#0F172A';
    ctx.font = STEM_FONT;

    for (let sIdx = 0; sIdx < measured.stemLines.length; sIdx += 1) {
      if (cursorY + STEM_LINE_H > SAFE_BOTTOM_Y) {
        const nextPage = startNewPage();
        if (!nextPage) break;
        currentPage = nextPage;
        cursorY = pageContentStartY;
        currentPage.ctx.textAlign = 'left';
        currentPage.ctx.textBaseline = 'top';
        currentPage.ctx.fillStyle = '#0F172A';
        currentPage.ctx.font = STEM_FONT;
      }
      currentPage.ctx.fillText(measured.stemLines[sIdx], MARGIN_X, cursorY);
      cursorY += STEM_LINE_H;
    }

    cursorY += 8;
    currentPage.ctx.font = OPT_FONT;
    currentPage.ctx.fillStyle = '#334155';

    if (measured.twoColumnOptions) {
      const col2X = MARGIN_X + 26 + (CONTENT_W - 26) / 2;
      for (let o = 0; o < measured.optionLinesList.length; o += 2) {
        if (cursorY + OPT_LINE_H > SAFE_BOTTOM_Y) {
          const nextPage = startNewPage();
          if (!nextPage) break;
          currentPage = nextPage;
          cursorY = pageContentStartY;
          currentPage.ctx.textAlign = 'left';
          currentPage.ctx.textBaseline = 'top';
          currentPage.ctx.font = OPT_FONT;
          currentPage.ctx.fillStyle = '#334155';
        }
        const leftText = measured.optionLinesList[o]?.[0] ?? '';
        const rightText = measured.optionLinesList[o + 1]?.[0] ?? '';
        currentPage.ctx.fillText(leftText, MARGIN_X + 26, cursorY);
        if (rightText) {
          currentPage.ctx.fillText(rightText, col2X, cursorY);
        }
        cursorY += OPT_LINE_H + 6;
      }
    } else {
      for (let o = 0; o < measured.optionLinesList.length; o += 1) {
        const optLines = measured.optionLinesList[o];
        for (let l = 0; l < optLines.length; l += 1) {
          if (cursorY + OPT_LINE_H > SAFE_BOTTOM_Y) {
            const nextPage = startNewPage();
            if (!nextPage) break;
            currentPage = nextPage;
            cursorY = pageContentStartY;
            currentPage.ctx.textAlign = 'left';
            currentPage.ctx.textBaseline = 'top';
            currentPage.ctx.font = OPT_FONT;
            currentPage.ctx.fillStyle = '#334155';
          }
          currentPage.ctx.fillText(optLines[l], MARGIN_X + 26, cursorY);
          cursorY += OPT_LINE_H;
        }
        cursorY += 5;
      }
    }

    cursorY += 20;
  }

  // Optional Answer Key section at the end
  if (rawOptions.includeAnswerKey && pages.length < MAX_PDF_PAGES) {
    const ansPage = startNewPage();
    if (ansPage) {
      currentPage = ansPage;
      cursorY = pageContentStartY;
      currentPage.ctx.textAlign = 'center';
      currentPage.ctx.textBaseline = 'top';
      currentPage.ctx.fillStyle = '#065F46';
      currentPage.ctx.font = `700 32px ${FONT_DISPLAY}`;
      currentPage.ctx.fillText('উত্তরমালা (Answer Key)', PAGE_W / 2, cursorY);
      cursorY += 54;

      const cols = 5;
      const cellW = CONTENT_W / cols;
      const cellH = 44;
      currentPage.ctx.textAlign = 'left';
      currentPage.ctx.font = `600 22px ${FONT_BODY}`;

      for (let i = 0; i < rawOptions.questions.length; i += 1) {
        const colIdx = i % cols;
        if (colIdx === 0 && i > 0) {
          cursorY += cellH;
          if (cursorY + cellH > SAFE_BOTTOM_Y) {
            const nextAnsPage = startNewPage();
            if (!nextAnsPage) break;
            currentPage = nextAnsPage;
            cursorY = pageContentStartY;
            currentPage.ctx.textAlign = 'left';
            currentPage.ctx.font = `600 22px ${FONT_BODY}`;
          }
        }
        const x = MARGIN_X + colIdx * cellW;
        currentPage.ctx.fillStyle = '#F4F7F5';
        currentPage.ctx.strokeStyle = '#D1DCD6';
        currentPage.ctx.lineWidth = 1;
        currentPage.ctx.fillRect(x + 4, cursorY, cellW - 8, cellH - 6);
        currentPage.ctx.strokeRect(x + 4, cursorY, cellW - 8, cellH - 6);

        currentPage.ctx.fillStyle = '#0F172A';
        currentPage.ctx.fillText(
          `${toBengaliNumber(i + 1)}. (${rawOptions.questions[i].correct_answer})`,
          x + 16,
          cursorY + 8
        );
      }
    }
  }

  // Draw Footers with final page numbers across all generated pages
  const totalPages = pages.length;
  for (let p = 0; p < totalPages; p += 1) {
    drawPageFooter(pages[p].ctx, p + 1, totalPages);
  }

  // Assemble PDF via jsPDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let p = 0; p < totalPages; p += 1) {
    if (p > 0) pdf.addPage('a4', 'portrait');
    const pngDataUrl = pages[p].canvas.toDataURL('image/png');
    pdf.addImage(pngDataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }

  const chapterPart =
    sanitizeText(rawOptions.chapterFilenamePart, 60) || 'সমন্বিত-মডেল-টেস্ট';
  const rawFilename = `${chapterPart}-পূর্ণমান-${toBengaliNumber(totalMarks)}-${BRAND_CONFIG.name}`;
  const filename = sanitizePdfFilename(rawFilename);

  pdf.save(filename);

  return {
    filename,
    pageCount: totalPages,
    questionCount: totalMarks,
  };
}
