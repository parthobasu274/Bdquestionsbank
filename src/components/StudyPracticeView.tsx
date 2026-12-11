import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  EyeOff,
  Filter,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import { EXAM_TAG_LABELS } from '../data/syllabus';
import {
  ExamTag,
  QuestionRecord,
  StudyFilters,
  SubjectNode,
} from '../types/questionBank';
import { toBengaliNumber } from '../utils/bengaliDigits';
import { sanitizeSearchQuery } from '../utils/sanitize';
import { QuestionCard } from './QuestionCard';

interface StudyPracticeViewProps {
  syllabus: SubjectNode[];
  questions: QuestionRecord[];
  filters: StudyFilters;
  onChangeFilters: (next: StudyFilters) => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onSubmitReport: (
    questionId: string,
    reason: string,
    suggestedCorrection: string,
    reporterNote: string
  ) => void;
  onStartMockFromFilters: () => void;
  onRecordStudy?: (question: QuestionRecord, isCorrect: boolean | null) => void;
}

const ITEMS_PER_PAGE = 15;

export const StudyPracticeView: React.FC<StudyPracticeViewProps> = ({
  syllabus,
  questions,
  filters,
  onChangeFilters,
  bookmarks,
  onToggleBookmark,
  onSubmitReport,
  onStartMockFromFilters,
  onRecordStudy,
}) => {
  const [hideAnswerMode, setHideAnswerMode] = useState(true);
  const [page, setPage] = useState(1);

  const lookupMaps = useMemo(() => {
    const subjectNames: Record<string, string> = {};
    const chapterNames: Record<string, string> = {};
    const topicNames: Record<string, string> = {};

    for (const s of syllabus) {
      subjectNames[s.id] = s.name;
      for (const c of s.chapters) {
        chapterNames[c.id] = c.name;
        for (const t of c.topics) {
          topicNames[t.id] = t.name;
        }
      }
    }
    return { subjectNames, chapterNames, topicNames };
  }, [syllabus]);

  const availableChapters = useMemo(() => {
    if (!filters.subject) return [];
    return syllabus.find((s) => s.id === filters.subject)?.chapters ?? [];
  }, [syllabus, filters.subject]);

  const availableTopics = useMemo(() => {
    if (!filters.chapter) return [];
    return availableChapters.find((c) => c.id === filters.chapter)?.topics ?? [];
  }, [availableChapters, filters.chapter]);

  const uniqueYears = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      if (q.exam_year) set.add(q.exam_year);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [questions]);

  const uniqueSources = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      if (q.source_book) set.add(q.source_book);
    }
    return Array.from(set);
  }, [questions]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const filteredQuestions = useMemo(() => {
    const qText = sanitizeSearchQuery(filters.searchQuery).toLowerCase();
    const ministryQuery = sanitizeSearchQuery(filters.examNameOrMinistry).toLowerCase();

    return questions.filter((item) => {
      if (filters.subject && item.subject !== filters.subject) return false;
      if (filters.chapter && item.chapter !== filters.chapter) return false;
      if (filters.topic && item.topic !== filters.topic) return false;
      if (filters.examTag && !item.exam_tags.includes(filters.examTag as ExamTag)) return false;
      if (filters.examYear && item.exam_year !== filters.examYear) return false;
      if (filters.sourceBook && item.source_book !== filters.sourceBook) return false;
      if (filters.bookmarkedOnly && !bookmarkSet.has(item.id)) return false;
      if (
        ministryQuery &&
        !item.exam_name_or_ministry.toLowerCase().includes(ministryQuery)
      ) {
        return false;
      }
      if (qText) {
        const matchBody =
          item.question_text.toLowerCase().includes(qText) ||
          item.explanation.toLowerCase().includes(qText) ||
          item.options.some((o) => o.text.toLowerCase().includes(qText));
        if (!matchBody) return false;
      }
      return true;
    });
  }, [questions, filters, bookmarkSet]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuestions = filteredQuestions.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const updateFilter = (patch: Partial<StudyFilters>) => {
    setPage(1);
    onChangeFilters({ ...filters, ...patch });
  };

  const resetFilters = () => {
    setPage(1);
    onChangeFilters({
      subject: '',
      chapter: '',
      topic: '',
      examTag: '',
      examYear: '',
      examNameOrMinistry: '',
      sourceBook: '',
      searchQuery: '',
      bookmarkedOnly: false,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Workspace Header & Self-Check Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white">
            প্রশ্ন অনুশীলন ও স্ব-পরীক্ষা
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            মোট <span className="font-mono-num font-semibold">{toBengaliNumber(filteredQuestions.length)}</span>টি প্রশ্ন পাওয়া গেছে
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setHideAnswerMode((prev) => !prev)}
            className={`min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border flex items-center gap-2 transition-colors cursor-pointer ${
              hideAnswerMode
                ? 'bg-emerald-800 text-white border-emerald-800 dark:bg-emerald-700 dark:border-emerald-700'
                : 'bg-white dark:bg-[#141D1A] text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            <EyeOff className="w-4 h-4" />
            <span>{hideAnswerMode ? 'স্ব-পরীক্ষা: উত্তর লুকানো' : 'উত্তর ও ব্যাখ্যা খোলা'}</span>
          </button>

          {filteredQuestions.length > 0 && (
            <button
              type="button"
              onClick={onStartMockFromFilters}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg border border-emerald-800 text-emerald-900 dark:border-emerald-500 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>এই প্রশ্নে মক টেস্ট</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Criteria Filter Bar */}
      <section className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            <Filter className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>বহুমুখী ফিল্টার</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>রিসেট করুন</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Subject */}
          <select
            aria-label="বিষয় নির্বাচন"
            value={filters.subject}
            onChange={(e) =>
              updateFilter({ subject: e.target.value, chapter: '', topic: '' })
            }
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
          >
            <option value="">সকল বিষয়</option>
            {syllabus.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Chapter */}
          <select
            aria-label="অধ্যায় নির্বাচন"
            value={filters.chapter}
            disabled={!filters.subject}
            onChange={(e) => updateFilter({ chapter: e.target.value, topic: '' })}
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100 disabled:opacity-50"
          >
            <option value="">সকল অধ্যায়</option>
            {availableChapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.chapterNumber ? `${c.chapterNumber}: ` : ''}
                {c.name}
              </option>
            ))}
          </select>

          {/* Topic */}
          <select
            aria-label="উপ-টপিক নির্বাচন"
            value={filters.topic}
            disabled={!filters.chapter}
            onChange={(e) => updateFilter({ topic: e.target.value })}
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100 disabled:opacity-50"
          >
            <option value="">সকল টপিক</option>
            {availableTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          {/* Exam Tag */}
          <select
            aria-label="পরীক্ষার ধরন"
            value={filters.examTag}
            onChange={(e) => updateFilter({ examTag: e.target.value })}
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
          >
            <option value="">সকল পরীক্ষা (BCS / NTRCA / Bank / NSI)</option>
            {Object.entries(EXAM_TAG_LABELS).map(([tag, label]) => (
              <option key={tag} value={tag}>
                {label}
              </option>
            ))}
          </select>

          {/* Exam Year */}
          <select
            aria-label="পরীক্ষার সাল"
            value={filters.examYear}
            onChange={(e) => updateFilter({ examYear: e.target.value })}
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
          >
            <option value="">সকল সাল</option>
            {uniqueYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {/* Source Book */}
          <select
            aria-label="মূল বই"
            value={filters.sourceBook}
            onChange={(e) => updateFilter({ sourceBook: e.target.value })}
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100"
          >
            <option value="">সকল বই ও সূত্র</option>
            {uniqueSources.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>

          {/* Exam Name / Ministry */}
          <input
            type="text"
            value={filters.examNameOrMinistry}
            onChange={(e) => updateFilter({ examNameOrMinistry: e.target.value })}
            placeholder="পরীক্ষা বা মন্ত্রণালয় (যেমন: ৪৬তম, খাদ্য, মাউশি)..."
            className="min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
          />

          {/* Keyword Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) => updateFilter({ searchQuery: e.target.value })}
              placeholder="প্রশ্ন বা ব্যাখ্যায় খুঁজুন..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => updateFilter({ bookmarkedOnly: !filters.bookmarkedOnly })}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border flex items-center gap-2 transition-colors cursor-pointer ${
              filters.bookmarkedOnly
                ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>শুধু বুকমার্ককৃত ({toBengaliNumber(bookmarks.length)})</span>
          </button>
        </div>
      </section>

      {/* Questions List */}
      <section className="space-y-4">
        {paginatedQuestions.length === 0 ? (
          <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-3">
            <p className="text-base font-medium text-neutral-700 dark:text-neutral-200">
              নির্বাচিত ফিল্টারে কোনো প্রশ্ন পাওয়া যায়নি।
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              অন্য অধ্যায় নির্বাচন করুন অথবা অ্যাডমিন প্যানেল থেকে এই অধ্যায়ে নতুন প্রশ্ন যোগ করুন।
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 text-white cursor-pointer"
            >
              সব ফিল্টার মুছুন
            </button>
          </div>
        ) : (
          paginatedQuestions.map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              indexNumber={(safePage - 1) * ITEMS_PER_PAGE + idx + 1}
              subjectName={lookupMaps.subjectNames[q.subject] ?? q.subject}
              chapterName={lookupMaps.chapterNames[q.chapter] ?? q.chapter}
              topicName={lookupMaps.topicNames[q.topic] ?? q.topic}
              hideAnswerMode={hideAnswerMode}
              isBookmarked={bookmarkSet.has(q.id)}
              onToggleBookmark={onToggleBookmark}
              onSubmitReport={onSubmitReport}
              onRecordStudy={onRecordStudy}
            />
          ))
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] disabled:opacity-40 cursor-pointer"
          >
            পূর্ববর্তী পাতা
          </button>
          <span className="font-mono-num text-sm text-neutral-600 dark:text-neutral-300">
            পাতা {toBengaliNumber(safePage)} / {toBengaliNumber(totalPages)}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141D1A] disabled:opacity-40 cursor-pointer"
          >
            পরবর্তী পাতা
          </button>
        </div>
      )}
    </div>
  );
};
