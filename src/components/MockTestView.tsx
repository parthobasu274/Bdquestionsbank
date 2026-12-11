import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileDown,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/branding';
import { EXAM_TAG_LABELS } from '../data/syllabus';
import {
  ExamTag,
  MockTestAttempt,
  MockTestConfig,
  OptionKey,
  QuestionRecord,
  SubjectNode,
} from '../types/questionBank';
import { formatTimeBengali, toBengaliNumber } from '../utils/bengaliDigits';
import { generateModelTestPdf } from '../utils/modelTestPdf';
import {
  clampNumber,
  parsePositiveIntegerInput,
  sanitizeText,
} from '../utils/sanitize';
import { BrandLogo } from './BrandLogo';

interface MockTestViewProps {
  syllabus: SubjectNode[];
  questions: QuestionRecord[];
  initialConfig: MockTestConfig;
  mockHistory: MockTestAttempt[];
  onSaveAttempt: (attempt: MockTestAttempt) => void;
}

type MockCheckMode = 'end' | 'instant';

function shuffleDeterministicBounded<T>(items: T[], limit: number): T[] {
  const copy = items.slice();
  const maxIdx = copy.length;
  for (let i = maxIdx - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy.slice(0, clampNumber(limit, 1, Math.min(500, copy.length)));
}

export const MockTestView: React.FC<MockTestViewProps> = ({
  syllabus,
  questions,
  initialConfig,
  mockHistory,
  onSaveAttempt,
}) => {
  const [isLiveTestActive, setIsLiveTestActive] = useState<boolean>(false);
  const [config, setConfig] = useState<MockTestConfig>(initialConfig);
  const [activeTestQuestions, setActiveTestQuestions] = useState<QuestionRecord[]>([]);
  const [answers, setAnswers] = useState<Record<string, OptionKey | null>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [latestAttempt, setLatestAttempt] = useState<MockTestAttempt | null>(null);
  const [checkMode, setCheckMode] = useState<MockCheckMode>('end');
  const [fallbackNotice, setFallbackNotice] = useState<string>('');
  const submittedRef = useRef(false);

  const [customCountText, setCustomCountText] = useState<string>(
    String(initialConfig.questionCount)
  );
  const [customHeaderLine, setCustomHeaderLine] = useState<string>('');
  const [modelTestHeading, setModelTestHeading] = useState<string>(
    BRAND_CONFIG.defaultModelTestTitle
  );
  const [includeAnswerKeyInPdf, setIncludeAnswerKeyInPdf] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfFeedback, setPdfFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [startError, setStartError] = useState<string>('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const answersRef = useRef<Record<string, OptionKey | null>>({});
  const activeQuestionsRef = useRef<QuestionRecord[]>([]);
  const elapsedSecondsRef = useRef<number>(0);
  const configRef = useRef<MockTestConfig>(initialConfig);

  answersRef.current = answers;
  activeQuestionsRef.current = activeTestQuestions;
  elapsedSecondsRef.current = elapsedSeconds;
  configRef.current = config;

  const scrollViewToTop = () => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      containerRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  useEffect(() => {
    submittedRef.current = false;
    setConfig(initialConfig);
    setCustomCountText(String(initialConfig.questionCount));
    setIsLiveTestActive(false);
    setActiveTestQuestions([]);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setSecondsLeft(0);
    setLatestAttempt(null);
    setFallbackNotice('');
    setStartError('');
  }, [initialConfig]);

  const availableChapters = useMemo(() => {
    if (!config.subject) return [];
    return syllabus.find((s) => s.id === config.subject)?.chapters ?? [];
  }, [syllabus, config.subject]);

  const availableTopics = useMemo(() => {
    if (!config.chapter) return [];
    return availableChapters.find((c) => c.id === config.chapter)?.topics ?? [];
  }, [availableChapters, config.chapter]);

  const uniqueYears = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      if (q.exam_year) set.add(q.exam_year);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [questions]);

  const matchingPool = useMemo(() => {
    return questions.filter((q) => {
      if (config.subject && q.subject !== config.subject) return false;
      if (config.chapter && q.chapter !== config.chapter) return false;
      if (config.topic && q.topic !== config.topic) return false;
      if (
        config.examTag &&
        (!Array.isArray(q.exam_tags) || !q.exam_tags.includes(config.examTag as ExamTag))
      ) {
        return false;
      }
      if (config.examYear && q.exam_year !== config.examYear) return false;
      return true;
    });
  }, [questions, config]);

  useEffect(() => {
    if (matchingPool.length > 0 && startError) {
      setStartError('');
    }
  }, [matchingPool.length, startError]);

  const finishTest = (
    finalAnswers: Record<string, OptionKey | null>,
    testQuestions: QuestionRecord[],
    spentSec: number
  ) => {
    if (submittedRef.current || testQuestions.length === 0) return;
    submittedRef.current = true;

    const currentConfig = configRef.current;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    const topicMap = new Map<
      string,
      {
        subject: string;
        chapter: string;
        topic: string;
        total: number;
        correct: number;
        wrong: number;
        unanswered: number;
      }
    >();

    for (const q of testQuestions) {
      const chosen = finalAnswers[q.id] ?? null;
      const key = `${q.subject}::${q.chapter}::${q.topic}`;
      const existingRow = topicMap.get(key) ?? {
        subject: q.subject,
        chapter: q.chapter,
        topic: q.topic,
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
      };
      existingRow.total += 1;

      if (!chosen) {
        unansweredCount += 1;
        existingRow.unanswered += 1;
      } else if (chosen === q.correct_answer) {
        correctCount += 1;
        existingRow.correct += 1;
      } else {
        wrongCount += 1;
        existingRow.wrong += 1;
      }
      topicMap.set(key, existingRow);
    }

    const penalty = currentConfig.negativeMarking ? wrongCount * 0.5 : 0;
    const rawScore = correctCount - penalty;
    const score = Math.round(rawScore * 100) / 100;
    const total = testQuestions.length;
    const accuracyPercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const attempt: MockTestAttempt = {
      id: `mock_${Date.now()}`,
      title: currentConfig.title || 'কাস্টম মক টেস্ট',
      createdAt: new Date().toLocaleDateString('bn-BD'),
      createdAtIso: new Date().toISOString(),
      questionIds: testQuestions.map((q) => q.id),
      answers: finalAnswers,
      totalQuestions: total,
      correctCount,
      wrongCount,
      unansweredCount,
      score,
      maxScore: total,
      accuracyPercent,
      negativeMarking: currentConfig.negativeMarking,
      timeSpentSeconds: spentSec,
      topicBreakdown: Array.from(topicMap.values()),
    };

    setLatestAttempt(attempt);
    onSaveAttempt(attempt);
    setIsLiveTestActive(false);
    scrollViewToTop();
  };

  useEffect(() => {
    if (!isLiveTestActive) return undefined;

    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (config.durationMinutes > 0) {
        setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isLiveTestActive, config.durationMinutes]);

  useEffect(() => {
    if (
      isLiveTestActive &&
      config.durationMinutes > 0 &&
      secondsLeft === 0 &&
      elapsedSecondsRef.current > 0 &&
      activeQuestionsRef.current.length > 0 &&
      !submittedRef.current
    ) {
      finishTest(
        answersRef.current,
        activeQuestionsRef.current,
        elapsedSecondsRef.current
      );
    }
  }, [isLiveTestActive, config.durationMinutes, secondsLeft]);

  const getEffectiveQuestionCount = (poolSize: number): number => {
    const maxAllowed = Math.max(1, poolSize);
    const parsed = parsePositiveIntegerInput(customCountText, maxAllowed);
    return clampNumber(parsed ?? config.questionCount, 1, maxAllowed);
  };

  const resolveLiveTestPool = (): {
    pool: QuestionRecord[];
    notice: string;
  } => {
    if (matchingPool.length > 0) {
      return { pool: matchingPool, notice: '' };
    }

    if (config.subject) {
      if (config.chapter) {
        const chapterPool = questions.filter(
          (q) => q.subject === config.subject && q.chapter === config.chapter
        );
        if (chapterPool.length > 0) {
          return {
            pool: chapterPool,
            notice:
              'নির্বাচিত সূক্ষ্ম ফিল্টারে প্রশ্ন না থাকায় এই অধ্যায়ের প্রশ্নগুলো থেকে মক টেস্ট লোড করা হয়েছে।',
          };
        }
      }

      const subjectPool = questions.filter((q) => q.subject === config.subject);
      if (subjectPool.length > 0) {
        return {
          pool: subjectPool,
          notice:
            'নির্বাচিত অধ্যায় বা উপ-টপিকে প্রশ্ন না থাকায় এই বিষয়ের প্রশ্নগুলো থেকে মক টেস্ট লোড করা হয়েছে।',
        };
      }
    }

    return {
      pool: questions,
      notice:
        'নির্বাচিত ফিল্টারে প্রশ্ন না থাকায় মূল প্রশ্নব্যাংক থেকে প্রশ্ন লোড করা হয়েছে।',
    };
  };

  const startLiveModelTest = () => {
    const { pool, notice } = resolveLiveTestPool();

    if (pool.length === 0) {
      setStartError('প্রশ্নব্যাংকে এখনো কোনো প্রশ্ন পাওয়া যায়নি।');
      return;
    }

    const effectiveCount = getEffectiveQuestionCount(pool.length);
    const selected = shuffleDeterministicBounded(pool, effectiveCount);
    if (selected.length === 0) {
      setStartError('প্রশ্ন লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      return;
    }

    submittedRef.current = false;
    setStartError('');
    setFallbackNotice(notice);
    setConfig((prev) => ({ ...prev, questionCount: effectiveCount }));
    setCustomCountText(String(effectiveCount));
    setActiveTestQuestions(selected);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setSecondsLeft(config.durationMinutes > 0 ? config.durationMinutes * 60 : 0);
    setLatestAttempt(null);
    setIsLiveTestActive(true);
    scrollViewToTop();
  };

  const resetToSetup = () => {
    submittedRef.current = false;
    setIsLiveTestActive(false);
    setLatestAttempt(null);
    setActiveTestQuestions([]);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setSecondsLeft(0);
    setFallbackNotice('');
    setStartError('');
    scrollViewToTop();
  };

  const getInputMaxLimit = (): number => {
    if (matchingPool.length > 0) return matchingPool.length;
    return Math.max(1, questions.length);
  };

  const handleCustomCountChange = (raw: string) => {
    setCustomCountText(raw);
    const maxAllowed = getInputMaxLimit();
    const parsed = parsePositiveIntegerInput(raw, maxAllowed);
    if (parsed !== null) {
      const clamped = clampNumber(parsed, 1, maxAllowed);
      setConfig((prev) => ({ ...prev, questionCount: clamped }));
    }
  };

  const handleCustomCountBlur = () => {
    const maxAllowed = getInputMaxLimit();
    const parsed = parsePositiveIntegerInput(customCountText, maxAllowed);
    const finalCount =
      parsed !== null
        ? clampNumber(parsed, 1, maxAllowed)
        : clampNumber(config.questionCount, 1, maxAllowed);
    setConfig((prev) => ({ ...prev, questionCount: finalCount }));
    setCustomCountText(String(finalCount));
  };

  const handleDownloadModelTestPdf = async () => {
    if (matchingPool.length === 0 || isExportingPdf) return;
    setPdfFeedback(null);
    setIsExportingPdf(true);

    try {
      const effectiveCount = getEffectiveQuestionCount(matchingPool.length);
      const selectedQuestions = shuffleDeterministicBounded(
        matchingPool,
        effectiveCount
      );
      const selectedSubject = syllabus.find((s) => s.id === config.subject);
      const selectedChapter = availableChapters.find((c) => c.id === config.chapter);
      const selectedTopic = availableTopics.find((t) => t.id === config.topic);

      const subjectLabel = selectedSubject ? selectedSubject.name : 'সব বিষয় মিলিয়ে';
      const chapterLabel = selectedChapter
        ? `${selectedChapter.chapterNumber ? `${selectedChapter.chapterNumber}: ` : ''}${selectedChapter.name}`
        : 'সকল অধ্যায়';
      const chapterFilenamePart = selectedChapter
        ? `${selectedChapter.chapterNumber ? `${selectedChapter.chapterNumber}-` : ''}${selectedChapter.name}`
        : selectedSubject
          ? `${selectedSubject.shortName}-সকল-অধ্যায়`
          : 'সমন্বিত-অধ্যায়';

      let topicLabel = selectedTopic ? selectedTopic.name : 'সকল টপিক';
      if (!selectedTopic && selectedSubject) {
        const topicMap = new Map<string, string>();
        for (const ch of selectedSubject.chapters) {
          for (const tp of ch.topics) {
            topicMap.set(tp.id, tp.name);
          }
        }
        const usedNames: string[] = [];
        for (const q of selectedQuestions) {
          const name = topicMap.get(q.topic);
          if (name && !usedNames.includes(name)) {
            usedNames.push(name);
            if (usedNames.length >= 3) break;
          }
        }
        if (usedNames.length > 0) {
          topicLabel = usedNames.join(', ');
        }
      }

      const filterParts: string[] = [];
      if (config.examTag) {
        filterParts.push(
          EXAM_TAG_LABELS[config.examTag as ExamTag] ?? config.examTag
        );
      }
      if (config.examYear) {
        filterParts.push(`সাল: ${config.examYear}`);
      }

      const result = await generateModelTestPdf({
        questions: selectedQuestions,
        customHeaderLine: sanitizeText(customHeaderLine, 110),
        testHeading:
          sanitizeText(modelTestHeading, 100) || BRAND_CONFIG.defaultModelTestTitle,
        subjectLabel,
        chapterLabel,
        chapterFilenamePart,
        topicLabel,
        examFilterLabel: filterParts.join(' · '),
        durationMinutes: config.durationMinutes,
        negativeMarking: config.negativeMarking,
        includeAnswerKey: includeAnswerKeyInPdf,
      });

      setPdfFeedback({
        type: 'success',
        message: `পিডিএফ ডাউনলোড হয়েছে: ${result.filename} (${toBengaliNumber(result.pageCount)} পৃষ্ঠা, ${toBengaliNumber(result.questionCount)}টি প্রশ্ন)`,
      });
    } catch {
      setPdfFeedback({
        type: 'error',
        message: 'পিডিএফ তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSelectOption = (questionId: string, optionKey: OptionKey) => {
    setAnswers((prev) => {
      if (checkMode === 'instant' && prev[questionId]) {
        return prev;
      }
      return {
        ...prev,
        [questionId]: prev[questionId] === optionKey ? null : optionKey,
      };
    });
  };

  const scrollToQuestion = (idx: number, questionId: string) => {
    setCurrentIdx(idx);
    const el = document.getElementById(`live-q-${questionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      ref={containerRef}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
    >
      {!isLiveTestActive && !latestAttempt && (
        <>
          <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white">
              মক টেস্ট ও মডেল পরীক্ষা
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              বিষয়, অধ্যায়, টপিক, পরীক্ষা বা সাল অনুযায়ী কাস্টম মক টেস্ট তৈরি করুন।
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    মক টেস্টের শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    maxLength={100}
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    বিষয়
                  </label>
                  <select
                    value={config.subject}
                    onChange={(e) =>
                      setConfig({ ...config, subject: e.target.value, chapter: '', topic: '' })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                  >
                    <option value="">সব বিষয় মিলিয়ে</option>
                    {syllabus.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    অধ্যায়
                  </label>
                  <select
                    value={config.chapter}
                    disabled={!config.subject}
                    onChange={(e) => setConfig({ ...config, chapter: e.target.value, topic: '' })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] disabled:opacity-50"
                  >
                    <option value="">সকল অধ্যায়</option>
                    {availableChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.chapterNumber ? `${c.chapterNumber}: ` : ''}
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    উপ-টপিক
                  </label>
                  <select
                    value={config.topic}
                    disabled={!config.chapter}
                    onChange={(e) => setConfig({ ...config, topic: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] disabled:opacity-50"
                  >
                    <option value="">সকল টপিক</option>
                    {availableTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    পরীক্ষার ধরন
                  </label>
                  <select
                    value={config.examTag}
                    onChange={(e) => setConfig({ ...config, examTag: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                  >
                    <option value="">সকল পরীক্ষা</option>
                    {Object.entries(EXAM_TAG_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    পরীক্ষার সাল
                  </label>
                  <select
                    value={config.examYear}
                    onChange={(e) => setConfig({ ...config, examYear: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                  >
                    <option value="">সকল সাল</option>
                    {uniqueYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    প্রশ্নের সংখ্যা
                  </label>
                  <div className="flex items-stretch gap-2">
                    <select
                      value={config.questionCount}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setConfig({ ...config, questionCount: val });
                        setCustomCountText(String(val));
                      }}
                      className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                    >
                      <option value={5}>৫টি প্রশ্ন</option>
                      <option value={10}>১০টি প্রশ্ন</option>
                      <option value={20}>২০টি প্রশ্ন</option>
                      <option value={30}>৩০টি প্রশ্ন</option>
                      <option value={50}>৫০টি প্রশ্ন</option>
                      {![5, 10, 20, 30, 50].includes(config.questionCount) && (
                        <option value={config.questionCount}>
                          {toBengaliNumber(config.questionCount)}টি (কাস্টম)
                        </option>
                      )}
                    </select>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={customCountText}
                      onChange={(e) => handleCustomCountChange(e.target.value)}
                      onBlur={handleCustomCountBlur}
                      placeholder="কাস্টম"
                      aria-label="কাস্টম প্রশ্নের সংখ্যা"
                      maxLength={4}
                      className="w-24 shrink-0 min-h-[44px] px-3 py-2 text-sm font-mono-num text-center rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    তালিকা থেকে বাছুন বা ১–
                    {toBengaliNumber(
                      matchingPool.length > 0
                        ? matchingPool.length
                        : Math.max(1, questions.length)
                    )}{' '}
                    লিখুন
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    সময়সীমা
                  </label>
                  <select
                    value={config.durationMinutes}
                    onChange={(e) =>
                      setConfig({ ...config, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                  >
                    <option value={5}>৫ মিনিট</option>
                    <option value={10}>১০ মিনিট</option>
                    <option value={20}>২০ মিনিট</option>
                    <option value={30}>৩০ মিনিট</option>
                    <option value={0}>সময়সীমাহীন অনুশীলন</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 flex items-center gap-2.5 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={config.negativeMarking}
                      onChange={(e) =>
                        setConfig({ ...config, negativeMarking: e.target.checked })
                      }
                      className="w-4 h-4 accent-emerald-800"
                    />
                    <span>ভুল উত্তরে ০.৫০ নম্বর কাটা (BCS নিয়ম)</span>
                  </label>
                </div>

                <div className="sm:col-span-2 pt-1">
                  <span className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
                    লাইভ মক টেস্টে উত্তর যাচাইয়ের ধরন
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCheckMode('end')}
                      className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        checkMode === 'end'
                          ? 'border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                          : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50/60 dark:bg-[#0F1714] text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">
                        সব শেষে যাচাই (মডেল পরীক্ষা)
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                        সব প্রশ্ন দাগিয়ে জমা দেওয়ার পর মোট নম্বর ও প্রতিটি প্রশ্নের সঠিক/ভুল উত্তর একসাথে দেখুন।
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCheckMode('instant')}
                      className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        checkMode === 'instant'
                          ? 'border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                          : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50/60 dark:bg-[#0F1714] text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">
                        তাৎক্ষণিক যাচাই (সাথে সাথে যাচাই)
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                        প্রতিটি প্রশ্নে অপশন দাগানোর সাথে সাথেই সঠিক উত্তর ও ব্যাখ্যা দেখে নিন।
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Model Test PDF Customization & Branding */}
              <div className="p-4 rounded-xl bg-neutral-50/80 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200/80 dark:border-neutral-800">
                  <BrandLogo />
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    মডেল টেস্ট PDF ব্র্যান্ডিং ও কাস্টম শিরোনাম
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      উপরের কাস্টম শিরোনাম / প্রতিষ্ঠানের নাম (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={customHeaderLine}
                      onChange={(e) => setCustomHeaderLine(e.target.value)}
                      maxLength={110}
                      placeholder="যেমন: উদয়ন কোচিং সেন্টার বা আপনার নাম"
                      className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      মডেল টেস্ট PDF-এর প্রধান শিরোনাম
                    </label>
                    <input
                      type="text"
                      value={modelTestHeading}
                      onChange={(e) => setModelTestHeading(e.target.value)}
                      maxLength={100}
                      placeholder={BRAND_CONFIG.defaultModelTestTitle}
                      className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAnswerKeyInPdf}
                    onChange={(e) => setIncludeAnswerKeyInPdf(e.target.checked)}
                    className="w-4 h-4 accent-emerald-800"
                  />
                  <span>PDF-এর শেষ পাতায় উত্তরমালা (Answer Key) যুক্ত করুন</span>
                </label>
              </div>

              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm text-neutral-600 dark:text-neutral-300">
                    বর্তমান ফিল্টারে উপযুক্ত প্রশ্ন:{' '}
                    <span className="font-mono-num font-bold text-emerald-800 dark:text-emerald-400">
                      {toBengaliNumber(matchingPool.length)}টি
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      disabled={matchingPool.length === 0 || isExportingPdf}
                      onClick={handleDownloadModelTestPdf}
                      className="min-h-[46px] px-5 py-2.5 text-sm font-semibold rounded-lg border border-emerald-800/30 dark:border-emerald-600/40 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 disabled:opacity-40 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>
                        {isExportingPdf
                          ? 'পিডিএফ তৈরি হচ্ছে...'
                          : 'মডেল টেস্ট PDF ডাউনলোড'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={questions.length === 0}
                      onClick={startLiveModelTest}
                      className="min-h-[46px] px-6 py-2.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white disabled:opacity-40 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>লাইভ মডেল টেস্ট শুরু করুন</span>
                    </button>
                  </div>
                </div>

                {(matchingPool.length === 0 || startError) && (
                  <p
                    role="status"
                    className="text-xs px-3.5 py-2.5 rounded-lg border bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200"
                  >
                    {startError ||
                      'নির্বাচিত ফিল্টারে কোনো প্রশ্ন নেই — তবুও "লাইভ মডেল টেস্ট শুরু করুন" চাপলে মূল প্রশ্নব্যাংক থেকে প্রশ্ন নিয়ে পরীক্ষা শুরু হবে।'}
                  </p>
                )}

                {pdfFeedback && (
                  <p
                    role="status"
                    className={`text-xs px-3 py-2 rounded-lg border ${
                      pdfFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                        : 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-800 dark:text-red-200'
                    }`}
                  >
                    {pdfFeedback.message}
                  </p>
                )}
              </div>
            </div>

            {/* Recent Attempts Sidebar */}
            <aside className="lg:col-span-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white pb-2 border-b border-neutral-100 dark:border-neutral-800">
                সাম্প্রতিক পরীক্ষার ফলাফল
              </h2>
              {mockHistory.length === 0 ? (
                <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
                  এখনো কোনো মক টেস্ট দেওয়া হয়নি। বাম দিক থেকে বিষয় বা অধ্যায় বেছে পরীক্ষা শুরু করুন।
                </p>
              ) : (
                <div className="space-y-3">
                  {mockHistory.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-1"
                    >
                      <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {item.title}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
                        স্কোর: {toBengaliNumber(item.score)} / {toBengaliNumber(item.maxScore)} · নির্ভুলতা {toBengaliNumber(item.accuracyPercent)}% · {item.createdAt}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {isLiveTestActive && activeTestQuestions.length > 0 && (
        <div className="space-y-6">
          {/* Active Test Bar */}
          <div className="md:sticky md:top-2 z-20 bg-white/95 dark:bg-[#141D1A]/95 backdrop-blur border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                {config.title}
              </div>
              <div className="font-mono-num text-base font-semibold text-neutral-900 dark:text-white">
                মোট {toBengaliNumber(activeTestQuestions.length)}টি প্রশ্ন · উত্তরিত{' '}
                {toBengaliNumber(Object.values(answers).filter(Boolean).length)}টি
              </div>
              {fallbackNotice && (
                <div className="text-xs text-amber-800 dark:text-amber-300">
                  {fallbackNotice}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Live Checking Mode Toggle */}
              <div
                role="group"
                aria-label="উত্তর যাচাইয়ের ধরন"
                className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-700 p-0.5 bg-neutral-100/80 dark:bg-[#0F1714]"
              >
                <button
                  type="button"
                  onClick={() => setCheckMode('end')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    checkMode === 'end'
                      ? 'bg-white dark:bg-[#1A2622] text-emerald-900 dark:text-emerald-200 font-semibold shadow-2xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  সব শেষে যাচাই
                </button>
                <button
                  type="button"
                  onClick={() => setCheckMode('instant')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    checkMode === 'instant'
                      ? 'bg-white dark:bg-[#1A2622] text-emerald-900 dark:text-emerald-200 font-semibold shadow-2xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  তাৎক্ষণিক যাচাই
                </button>
              </div>

              <div className="flex items-center gap-1.5 font-mono-num text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>
                  {config.durationMinutes > 0
                    ? `বাকি ${formatTimeBengali(secondsLeft)}`
                    : `সময় ${formatTimeBengali(elapsedSeconds)}`}
                </span>
              </div>

              <button
                type="button"
                onClick={resetToSetup}
                className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>নতুন টেস্ট / ফিরে যান</span>
              </button>

              <button
                type="button"
                onClick={() => finishTest(answers, activeTestQuestions, elapsedSeconds)}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
              >
                পরীক্ষা শেষ করুন / সাবমিট
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Scrollable All-Questions List */}
            <div className="lg:col-span-8 space-y-5">
              {activeTestQuestions.map((q, idx) => {
                const selectedOpt = answers[q.id] ?? null;
                const showInstantFeedback =
                  checkMode === 'instant' && selectedOpt !== null;
                const isInstantCorrect =
                  showInstantFeedback && selectedOpt === q.correct_answer;

                return (
                  <article
                    key={q.id}
                    id={`live-q-${q.id}`}
                    onFocus={() => setCurrentIdx(idx)}
                    className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono-num font-semibold text-neutral-700 dark:text-neutral-200">
                        প্রশ্ন {toBengaliNumber(idx + 1)} /{' '}
                        {toBengaliNumber(activeTestQuestions.length)} ·{' '}
                        {q.exam_name_or_ministry} ({q.exam_year})
                      </span>

                      {showInstantFeedback && (
                        isInstantCorrect ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>সঠিক উত্তর</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-400">
                            <XCircle className="w-4 h-4" />
                            <span>ভুল (সঠিক উত্তর: {q.correct_answer})</span>
                          </span>
                        )
                      )}
                    </div>

                    <h2 className="text-[16.5px] sm:text-[18px] font-semibold text-neutral-900 dark:text-white leading-[1.85] whitespace-pre-line">
                      {q.question_text}
                    </h2>

                    <div role="radiogroup" aria-label={`প্রশ্ন ${toBengaliNumber(idx + 1)}`} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(Array.isArray(q.options) ? q.options : []).map((opt) => {
                        const isSelected = selectedOpt === opt.key;
                        const isCorrectOpt = opt.key === q.correct_answer;

                        let optionStyle =
                          'border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#0F1714] hover:border-emerald-700/50 text-neutral-800 dark:text-neutral-200';

                        if (showInstantFeedback) {
                          if (isCorrectOpt) {
                            optionStyle =
                              'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                          } else if (isSelected && !isCorrectOpt) {
                            optionStyle =
                              'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200';
                          }
                        } else if (isSelected) {
                          optionStyle =
                            'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                        }

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-disabled={checkMode === 'instant' && selectedOpt !== null}
                            onClick={() => {
                              setCurrentIdx(idx);
                              handleSelectOption(q.id, opt.key);
                            }}
                            className={`min-h-[48px] px-4 py-2.5 rounded-lg border text-left text-[15px] sm:text-[16px] leading-[1.7] flex items-center justify-between gap-3 transition-colors ${
                              checkMode === 'instant' && selectedOpt !== null
                                ? 'cursor-default'
                                : 'cursor-pointer'
                            } ${optionStyle}`}
                          >
                            <span className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className={`mt-1 w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                                  isSelected
                                    ? 'border-emerald-700 dark:border-emerald-400'
                                    : 'border-neutral-400 dark:border-neutral-600'
                                }`}
                              >
                                {isSelected && (
                                  <span className="w-2 h-2 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                                )}
                              </span>
                              <span className="font-semibold shrink-0">({opt.key})</span>
                              <span>{opt.text}</span>
                            </span>

                            {showInstantFeedback && isCorrectOpt && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            )}
                            {showInstantFeedback && isSelected && !isCorrectOpt && (
                              <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {showInstantFeedback && (() => {
                      const correctOptText =
                        q.options.find((o) => o.key === q.correct_answer)?.text ?? '';
                      return (
                        <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 text-[14.5px] sm:text-[15.5px] leading-[1.82] text-neutral-700 dark:text-neutral-300 space-y-1.5">
                          <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                            সঠিক উত্তর: ({q.correct_answer}) {correctOptText}
                          </div>
                          {q.explanation && (
                            <div className="whitespace-pre-line">
                              <span className="font-semibold text-neutral-900 dark:text-white">
                                ব্যাখ্যা:{' '}
                              </span>
                              {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </article>
                );
              })}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={resetToSetup}
                  className="min-h-[48px] px-5 py-3 text-sm font-medium rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>নতুন টেস্ট / ফিরে যান</span>
                </button>

                <button
                  type="button"
                  onClick={() => finishTest(answers, activeTestQuestions, elapsedSeconds)}
                  className="min-h-[48px] px-6 py-3 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
                >
                  পরীক্ষা শেষ করুন / সাবমিট
                </button>
              </div>
            </div>

            {/* Sticky Question Palette */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  প্রশ্ন নেভিগেটর
                </h3>
                <span className="font-mono-num text-xs text-neutral-500">
                  উত্তরিত: {toBengaliNumber(Object.values(answers).filter(Boolean).length)} /{' '}
                  {toBengaliNumber(activeTestQuestions.length)}
                </span>
              </div>

              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {checkMode === 'instant'
                  ? 'তাৎক্ষণিক যাচাই চালু: অপশন দাগানোর পর উত্তর ও ব্যাখ্যা দেখাবে।'
                  : 'সব শেষে যাচাই চালু: সাবমিট করার পর সব উত্তর একসাথে যাচাই হবে।'}
              </p>

              <div className="grid grid-cols-5 gap-2">
                {activeTestQuestions.map((q, idx) => {
                  const chosen = answers[q.id] ?? null;
                  const isAnswered = Boolean(chosen);
                  const isCurrent = idx === currentIdx;
                  const instantRight =
                    checkMode === 'instant' && isAnswered && chosen === q.correct_answer;
                  const instantWrong =
                    checkMode === 'instant' && isAnswered && chosen !== q.correct_answer;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => scrollToQuestion(idx, q.id)}
                      className={`min-h-[40px] rounded-lg font-mono-num text-sm font-medium border transition-colors cursor-pointer ${
                        instantRight
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                          : instantWrong
                            ? 'border-red-400 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                            : isCurrent
                              ? 'border-emerald-800 bg-emerald-800 text-white'
                              : isAnswered
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {toBengaliNumber(idx + 1)}
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>
      )}

      {!isLiveTestActive && latestAttempt && (
        <div className="space-y-6">
          {/* Scoreboard */}
          <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  ফলাফল ও বিশ্লেষণ · {latestAttempt.title}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1">
                  প্রাপ্ত নম্বর: {toBengaliNumber(latestAttempt.score)} / {toBengaliNumber(latestAttempt.maxScore)}
                </h2>
              </div>

              <button
                type="button"
                onClick={resetToSetup}
                className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>নতুন টেস্ট / ফিরে যান</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800">
                <div className="text-xs text-neutral-500">সঠিক উত্তর</div>
                <div className="font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                  {toBengaliNumber(latestAttempt.correctCount)}টি
                </div>
              </div>
              <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800">
                <div className="text-xs text-neutral-500">ভুল উত্তর</div>
                <div className="font-mono-num text-2xl font-bold text-red-700 dark:text-red-400 mt-1">
                  {toBengaliNumber(latestAttempt.wrongCount)}টি
                </div>
              </div>
              <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800">
                <div className="text-xs text-neutral-500">নির্ভুলতা</div>
                <div className="font-mono-num text-2xl font-bold text-neutral-900 dark:text-white mt-1">
                  {toBengaliNumber(latestAttempt.accuracyPercent)}%
                </div>
              </div>
              <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800">
                <div className="text-xs text-neutral-500">ব্যয়িত সময়</div>
                <div className="font-mono-num text-2xl font-bold text-neutral-900 dark:text-white mt-1">
                  {formatTimeBengali(latestAttempt.timeSpentSeconds)}
                </div>
              </div>
            </div>
          </section>

          {/* Question-by-Question Review */}
          <section className="space-y-4">
            <h3 className="font-display text-xl font-bold text-neutral-900 dark:text-white">
              প্রশ্নভিত্তিক পূর্ণাঙ্গ রিভিউ ও ব্যাখ্যা
            </h3>
            {activeTestQuestions.map((q, idx) => {
              const userChoice = latestAttempt.answers[q.id];
              const isCorrect = userChoice === q.correct_answer;

              return (
                <article
                  key={q.id}
                  className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-semibold text-neutral-600 dark:text-neutral-300">
                      প্রশ্ন {toBengaliNumber(idx + 1)} · {q.exam_name_or_ministry} ({q.exam_year})
                    </span>
                    {isCorrect ? (
                      <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>সঠিক</span>
                      </span>
                    ) : userChoice ? (
                      <span className="flex items-center gap-1 font-semibold text-red-700 dark:text-red-400">
                        <XCircle className="w-4 h-4" />
                        <span>ভুল (আপনার উত্তর: {userChoice} · সঠিক উত্তর: {q.correct_answer})</span>
                      </span>
                    ) : (
                      <span className="font-medium text-neutral-500 dark:text-neutral-400">
                        উত্তর দেওয়া হয়নি · সঠিক উত্তর: {q.correct_answer}
                      </span>
                    )}
                  </div>

                  <p className="text-[16px] sm:text-[17.5px] leading-[1.85] font-semibold text-neutral-900 dark:text-white whitespace-pre-line">
                    {q.question_text}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[14.5px] sm:text-[15.5px] leading-[1.7]">
                    {q.options.map((o) => {
                      const isAns = o.key === q.correct_answer;
                      const isUserWrong = o.key === userChoice && !isAns;
                      return (
                        <div
                          key={o.key}
                          className={`px-3.5 py-2.5 rounded-lg border ${
                            isAns
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-emerald-950 dark:text-emerald-200'
                              : isUserWrong
                                ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                                : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          ({o.key}) {o.text}
                        </div>
                      );
                    })}
                  </div>

                  {(!isCorrect || q.explanation) && (
                    <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 text-[14.5px] sm:text-[15.5px] leading-[1.82] text-neutral-700 dark:text-neutral-300 space-y-1.5">
                      {!isCorrect && (
                        <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                          সঠিক উত্তর: ({q.correct_answer}){' '}
                          {q.options.find((o) => o.key === q.correct_answer)?.text ?? ''}
                        </div>
                      )}
                      {q.explanation && (
                        <div className="whitespace-pre-line">
                          <span className="font-semibold text-neutral-900 dark:text-white">
                            ব্যাখ্যা:{' '}
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
};
