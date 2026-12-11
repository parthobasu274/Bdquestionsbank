import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIREBASE_PROJECT_ID = 'bdquestionsbank';
const DEFAULT_ADMIN_EMAILS = ['parthobasu274@gmail.com'];
const GEMINI_MODEL = 'gemini-4-hydrogen';

const adminApp =
  getApps().length > 0 ? getApp() : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const adminAuth = getAuth(adminApp);

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...configured]);
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

// Bounded in-memory rate limiter per IP + UID
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 1000) {
    for (const [k, v] of rateLimitMap.entries()) {
      if (v.resetAt <= now) rateLimitMap.delete(k);
    }
  }
  const existing = rateLimitMap.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

interface AuthenticatedRequest extends Request {
  authUser?: DecodedIdToken;
}

async function requireVerifiedAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(`ip:${ip}`)) {
    res.status(429).json({
      ok: false,
      error: 'অনুরোধের সীমা অতিক্রম করেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      ok: false,
      error: 'অ্যাডমিন অনুমোদনের জন্য লগইন টোকেন প্রয়োজন।',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ ok: false, error: 'অবৈধ টোকেন।' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').trim().toLowerCase();
    const allowedEmails = getAllowedAdminEmails();

    if (!decoded.email_verified || !email || !allowedEmails.has(email)) {
      res.status(403).json({
        ok: false,
        error: 'এই কাজটি শুধুমাত্র যাচাইকৃত অ্যাডমিন অ্যাকাউন্টের জন্য সংরক্ষিত।',
      });
      return;
    }

    if (!checkRateLimit(`uid:${decoded.uid}`)) {
      res.status(429).json({
        ok: false,
        error: 'এই অ্যাকাউন্ট থেকে স্বল্প সময়ে অনেকগুলো AI রিভিউ অনুরোধ পাঠানো হয়েছে।',
      });
      return;
    }

    req.authUser = decoded;
    next();
  } catch {
    res.status(401).json({
      ok: false,
      error: 'সেশন মেয়াদোত্তীর্ণ বা অকার্যকর। অনুগ্রহ করে পুনরায় সাইন ইন করুন।',
    });
  }
}

interface ReviewRequestOption {
  key: string;
  text: string;
}

const VALID_OPTION_KEYS = ['ক', 'খ', 'গ', 'ঘ'] as const;
type ValidOptionKey = (typeof VALID_OPTION_KEYS)[number];

function normalizeOptionKey(raw: unknown): ValidOptionKey | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed === 'ক' || trimmed === 'খ' || trimmed === 'গ' || trimmed === 'ঘ') {
    return trimmed;
  }
  const upper = trimmed.toUpperCase();
  if (upper === 'A') return 'ক';
  if (upper === 'B') return 'খ';
  if (upper === 'C') return 'গ';
  if (upper === 'D') return 'ঘ';
  return undefined;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'prostuti-kosh-api', timestamp: new Date().toISOString() });
  });

  app.post(
    '/api/admin/review-report',
    requireVerifiedAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error: 'সার্ভারে GEMINI_API_KEY কনফিগার করা হয়নি। AI Studio Secrets-এ কী যুক্ত করুন।',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const questionText = cleanText(body.questionText, 2000);
      const currentCorrectAnswer = normalizeOptionKey(body.correctAnswer);
      const currentExplanation = cleanText(body.explanation, 3000);
      const reason = cleanText(body.reason, 200);
      const suggestedCorrection = cleanText(body.suggestedCorrection, 500);
      const reporterNote = cleanText(body.reporterNote, 800);
      const subjectLabel = cleanText(body.subjectLabel, 120);
      const chapterLabel = cleanText(body.chapterLabel, 120);
      const topicLabel = cleanText(body.topicLabel, 120);

      const rawOptions = Array.isArray(body.options) ? body.options : [];
      const sanitizedOptions: ReviewRequestOption[] = rawOptions
        .slice(0, 4)
        .map((item, idx) => {
          const obj = (typeof item === 'object' && item !== null ? item : {}) as Record<
            string,
            unknown
          >;
          return {
            key: normalizeOptionKey(obj.key) ?? VALID_OPTION_KEYS[idx] ?? 'ক',
            text: cleanText(obj.text, 400),
          };
        });

      if (!questionText || sanitizedOptions.length !== 4 || !currentCorrectAnswer) {
        res.status(400).json({
          ok: false,
          error: 'রিভিউ করার জন্য প্রশ্নের পূর্ণাঙ্গ তথ্য ও ৪টি অপশন প্রয়োজন।',
        });
        return;
      }

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const prompt = [
          'আপনি বাংলাদেশের বিসিএস (BCS), এনটিআরসিএ (NTRCA), ব্যাংক, এনএসআই (NSI) এবং সরকারি চাকরির পরীক্ষার একজন অভিজ্ঞ বিষয়ভিত্তিক পরীক্ষক ও প্রশ্ন-সম্পাদক।',
          'নিচের প্রশ্নের ওপর এক শিক্ষার্থী ভুলের রিপোর্ট পাঠিয়েছেন। প্রশ্ন, অপশন, বর্তমান উত্তর, বর্তমান ব্যাখ্যা এবং শিক্ষার্থীর প্রস্তাবনা নিরপেক্ষভাবে যাচাই করুন এবং নির্ভুল বাংলায় সংশোধন প্রস্তাব দিন।',
          '',
          `বিষয়: ${subjectLabel || 'অনির্ধারিত'} | অধ্যায়: ${chapterLabel || 'অনির্ধারিত'} | টপিক: ${topicLabel || 'অনির্ধারিত'}`,
          `প্রশ্ন: ${questionText}`,
          'অপশনসমূহ:',
          ...sanitizedOptions.map((o) => `(${o.key}) ${o.text}`),
          `বর্তমানে সংরক্ষিত সঠিক উত্তর: (${currentCorrectAnswer})`,
          `বর্তমান ব্যাখ্যা: ${currentExplanation || 'নেই'}`,
          '',
          `শিক্ষার্থীর রিপোর্টের ধরন: ${reason || 'সাধারণ সংশোধন'}`,
          `শিক্ষার্থীর প্রস্তাবিত সংশোধন: ${suggestedCorrection || 'উল্লেখ নেই'}`,
          `শিক্ষার্থীর বিস্তারিত মন্তব্য: ${reporterNote || 'উল্লেখ নেই'}`,
          '',
          'নির্দেশনা:',
          '1. প্রকৃত তথ্য, ব্যাকরণ (NCTB), গণিতের নিয়ম বা সাধারণ জ্ঞান যাচাই করে সিদ্ধান্ত নিন বর্তমান প্রশ্নে বা উত্তরে সত্যিই কোনো ভুল আছে কিনা।',
          '2. verdict হবে: "confirmed_error" (ভুল প্রমাণিত হলে), "no_error_found" (বর্তমান প্রশ্ন ও উত্তর সঠিক হলে), অথবা "needs_clarification" (প্রশ্ন অস্পষ্ট বা একাধিক উত্তর সম্ভব হলে)।',
          '3. যদি প্রশ্ন, কোনো অপশনের বানান, সঠিক উত্তর বা ব্যাখ্যা উন্নত/সংশোধন করা প্রয়োজন হয়, তবে পরিষ্কার শুদ্ধ বাংলায় suggestedQuestionText, suggestedOptions, suggestedCorrectAnswer এবং suggestedExplanation প্রদান করুন।',
          '4. যদি কোনো পরিবর্তন না লাগে তবুও বর্তমান সঠিক উত্তর ও স্পষ্ট একাডেমিক ব্যাখ্যা analysisSummary-তে তুলে ধরুন।',
        ].join('\n');

        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: {
                  type: Type.STRING,
                  enum: ['confirmed_error', 'no_error_found', 'needs_clarification'],
                },
                isQuestionError: { type: Type.BOOLEAN },
                suggestedCorrectAnswer: {
                  type: Type.STRING,
                  enum: ['ক', 'খ', 'গ', 'ঘ'],
                },
                suggestedQuestionText: { type: Type.STRING },
                suggestedOptions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: { type: Type.STRING, enum: ['ক', 'খ', 'গ', 'ঘ'] },
                      text: { type: Type.STRING },
                    },
                    required: ['key', 'text'],
                  },
                },
                suggestedExplanation: { type: Type.STRING },
                analysisSummary: { type: Type.STRING },
                confidence: {
                  type: Type.STRING,
                  enum: ['high', 'medium', 'low'],
                },
              },
              required: [
                'verdict',
                'isQuestionError',
                'suggestedCorrectAnswer',
                'suggestedQuestionText',
                'suggestedOptions',
                'suggestedExplanation',
                'analysisSummary',
                'confidence',
              ],
            },
          },
        });

        const rawJsonText = response.text;
        if (!rawJsonText) {
          res.status(502).json({
            ok: false,
            error: 'Gemini AI থেকে কোনো উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।',
          });
          return;
        }

        const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
        const verdict =
          parsed.verdict === 'confirmed_error' ||
          parsed.verdict === 'no_error_found' ||
          parsed.verdict === 'needs_clarification'
            ? parsed.verdict
            : 'needs_clarification';

        const confidence =
          parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'low'
            ? parsed.confidence
            : 'medium';

        const parsedOptionsRaw = Array.isArray(parsed.suggestedOptions)
          ? parsed.suggestedOptions
          : sanitizedOptions;
        const normalizedOptions = VALID_OPTION_KEYS.map((expectedKey, idx) => {
          const found = parsedOptionsRaw.find((o) => {
            const obj = (typeof o === 'object' && o !== null ? o : {}) as Record<string, unknown>;
            return normalizeOptionKey(obj.key) === expectedKey;
          }) as Record<string, unknown> | undefined;
          const fallback = sanitizedOptions[idx];
          const text = cleanText(found?.text, 400) || fallback.text;
          return { key: expectedKey, text };
        });

        const review = {
          verdict,
          isQuestionError: Boolean(parsed.isQuestionError),
          suggestedCorrectAnswer:
            normalizeOptionKey(parsed.suggestedCorrectAnswer) ?? currentCorrectAnswer,
          suggestedQuestionText: cleanText(parsed.suggestedQuestionText, 2000) || questionText,
          suggestedOptions: normalizedOptions,
          suggestedExplanation:
            cleanText(parsed.suggestedExplanation, 4000) || currentExplanation,
          analysisSummary:
            cleanText(parsed.analysisSummary, 2500) || 'বিশ্লেষণ সম্পন্ন হয়েছে।',
          confidence,
          reviewedAt: new Date().toISOString(),
          model: GEMINI_MODEL,
        };

        res.json({ ok: true, review });
      } catch (err) {
        console.error('Gemini report review error:', err instanceof Error ? err.message : String(err));
        res.status(500).json({
          ok: false,
          error: 'AI রিভিউ প্রক্রিয়া করতে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।',
        });
      }
    }
  );

  const isDev =
    process.env.NODE_ENV !== 'production' &&
    process.env.npm_lifecycle_event !== 'start';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Prostuti Kosh server running on http://0.0.0.0:${port}`);
  });
}

void createServer();
