import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Moon,
  Play,
  Search,
  Sun,
  BookOpen,
} from 'lucide-react';
import { QuestionRecord, SubjectNode } from '../types/questionBank';
import { toBengaliNumber } from '../utils/bengaliDigits';
import { sanitizeSearchQuery } from '../utils/sanitize';

interface SyllabusIndexViewProps {
  syllabus: SubjectNode[];
  questions: QuestionRecord[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenStudy: (subjectId: string, chapterId?: string, topicId?: string) => void;
  onStartMock: (subjectId: string, chapterId?: string, topicId?: string) => void;
  completedTopicIds?: Set<string>;
  onToggleTopicComplete?: (
    subjectId: string,
    chapterId: string,
    topicId: string,
    nextDone: boolean
  ) => void;
}

export const SyllabusIndexView: React.FC<SyllabusIndexViewProps> = ({
  syllabus,
  questions,
  theme,
  onToggleTheme,
  onOpenStudy,
  onStartMock,
  completedTopicIds,
  onToggleTopicComplete,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(syllabus[0]?.id ?? 'bangla');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const bySubject: Record<string, number> = {};
    const byChapter: Record<string, number> = {};
    const byTopic: Record<string, number> = {};

    for (const q of questions) {
      bySubject[q.subject] = (bySubject[q.subject] ?? 0) + 1;
      byChapter[q.chapter] = (byChapter[q.chapter] ?? 0) + 1;
      byTopic[q.topic] = (byTopic[q.topic] ?? 0) + 1;
    }
    return { bySubject, byChapter, byTopic };
  }, [questions]);

  const totalChapters = useMemo(
    () => syllabus.reduce((acc, s) => acc + s.chapters.length, 0),
    [syllabus]
  );

  const totalTopics = useMemo(
    () =>
      syllabus.reduce(
        (acc, s) => acc + s.chapters.reduce((cAcc, c) => cAcc + c.topics.length, 0),
        0
      ),
    [syllabus]
  );

  const activeSubject = useMemo(
    () => syllabus.find((s) => s.id === selectedSubjectId) ?? syllabus[0],
    [syllabus, selectedSubjectId]
  );

  const filteredChapters = useMemo(() => {
    if (!activeSubject) return [];
    const cleanQ = sanitizeSearchQuery(query).toLowerCase();
    if (!cleanQ) return activeSubject.chapters;

    return activeSubject.chapters.filter((ch) => {
      if (ch.name.toLowerCase().includes(cleanQ)) return true;
      if (ch.chapterNumber?.toLowerCase().includes(cleanQ)) return true;
      return ch.topics.some((t) => t.name.toLowerCase().includes(cleanQ));
    });
  }, [activeSubject, query]);

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: prev[chapterId] === undefined ? false : !prev[chapterId],
    }));
  };

  const isChapterExpanded = (chapterId: string) => {
    if (query.trim()) return true;
    return expandedChapters[chapterId] ?? true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Editorial Hero & Workspace Controls */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            বিসিএস · এনটিআরসিএ (কলেজ, স্কুল, স্কুল-২) · ব্যাংক · এনএসআই · মন্ত্রণালয় নিয়োগ
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-neutral-900 dark:text-neutral-50 leading-tight">
            বিষয় ও অধ্যায়ভিত্তিক পূর্ণাঙ্গ সূচিপত্র ও প্রশ্নব্যাংক
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Master (ইংরেজি), Khairul&apos;s Basic Math (গণিত), NCTB বাংলা ভাষার ব্যাকরণ এবং George&apos;s MP3 বাংলাদেশ—এই মূল কাঠামোর ওপর ভিত্তি করে প্রতিটি অধ্যায় ও উপ-টপিক সুবিন্যস্তভাবে সংরক্ষিত।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#16201C] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'হালকা থিম' : 'ডার্ক রিডিং'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenStudy(activeSubject?.id ?? 'bangla')}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>সব প্রশ্ন অনুশীলন</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">মোট বিষয়</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1">
            {toBengaliNumber(syllabus.length)}টি
          </p>
        </div>
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">সংরক্ষিত অধ্যায়</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1">
            {toBengaliNumber(totalChapters)}টি
          </p>
        </div>
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">সূক্ষ্ম উপ-টপিক</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1">
            {toBengaliNumber(totalTopics)}টি
          </p>
        </div>
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">মোট প্রশ্নসম্ভার</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-emerald-800 dark:text-emerald-400 mt-1">
            {toBengaliNumber(questions.length)}টি
          </p>
        </div>
      </section>

      {/* Interactive Subject + Chapter/Topic Tree */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Subject Sidebar / Selector */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 space-y-2">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 px-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
            বিষয় তালিকা (বিসিএস পূর্ণমানসহ)
          </h2>
          <div className="space-y-1">
            {syllabus.map((subject) => {
              const isSelected = subject.id === activeSubject?.id;
              const qCount = counts.bySubject[subject.id] ?? 0;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className={`w-full min-h-[46px] px-3 py-2.5 rounded-lg text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold border border-emerald-200 dark:border-emerald-800'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm truncate">{subject.name}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 font-normal">
                      {toBengaliNumber(subject.chapters.length)} অধ্যায়
                      {subject.marks ? ` · নম্বর ${subject.marks}` : ''}
                    </div>
                  </div>
                  <span className="font-mono-num text-xs shrink-0 text-neutral-600 dark:text-neutral-400">
                    {toBengaliNumber(qCount)} প্রশ্ন
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chapter & Sub-topic Panel */}
        <div className="lg:col-span-8 space-y-4">
          {activeSubject && (
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                    {activeSubject.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                    সূত্র: {activeSubject.sourceRef}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenStudy(activeSubject.id)}
                    className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-100 transition-colors cursor-pointer"
                  >
                    অধ্যায়ভিত্তিক পড়ুন
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartMock(activeSubject.id)}
                    className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>মক টেস্ট দিন</span>
                  </button>
                </div>
              </div>

              {/* Search inside syllabus */}
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="অধ্যায় বা টপিক খুঁজুন (যেমন: সমাস, Preposition, শতকরা, সংবিধান)..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              {/* Chapters Accordion */}
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredChapters.length === 0 ? (
                  <p className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    আপনার অনুসন্ধানের সাথে মিলে এমন কোনো অধ্যায় বা টপিক পাওয়া যায়নি।
                  </p>
                ) : (
                  filteredChapters.map((chapter) => {
                    const expanded = isChapterExpanded(chapter.id);
                    const chCount = counts.byChapter[chapter.id] ?? 0;

                    return (
                      <div key={chapter.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleChapter(chapter.id)}
                            className="min-h-[44px] flex items-center gap-2.5 text-left flex-1 cursor-pointer group"
                          >
                            {expanded ? (
                              <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                            )}
                            <div>
                              <span className="text-xs font-medium text-emerald-800 dark:text-emerald-400 mr-2">
                                {chapter.chapterNumber}
                              </span>
                              <span className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition-colors">
                                {chapter.name}
                              </span>
                            </div>
                          </button>

                          <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0">
                            <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
                              {chCount > 0
                                ? `${toBengaliNumber(chCount)}টি প্রশ্ন`
                                : 'নতুন প্রশ্নের জন্য প্রস্তুত'}
                            </span>
                            {chCount > 0 && (
                              <button
                                type="button"
                                onClick={() => onOpenStudy(activeSubject.id, chapter.id)}
                                className="min-h-[36px] px-3 py-1 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                              >
                                প্রশ্ন দেখুন
                              </button>
                            )}
                          </div>
                        </div>

                        {expanded && (
                          <div className="mt-2 pl-6 space-y-1.5">
                            {chapter.topics.map((topic) => {
                              const tCount = counts.byTopic[topic.id] ?? 0;
                              const isCompleted = completedTopicIds?.has(topic.id) ?? false;
                              return (
                                <div
                                  key={topic.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 px-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                                >
                                  <div className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                                    {onToggleTopicComplete && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onToggleTopicComplete(
                                            activeSubject.id,
                                            chapter.id,
                                            topic.id,
                                            !isCompleted
                                          )
                                        }
                                        title={isCompleted ? 'পঠিত হিসেবে চিহ্নিত' : 'পঠিত চিহ্ন দিন'}
                                        aria-label={isCompleted ? 'পঠিত হিসেবে চিহ্নিত' : 'পঠিত চিহ্ন দিন'}
                                        className={`shrink-0 cursor-pointer ${
                                          isCompleted
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : 'text-neutral-400 hover:text-emerald-700'
                                        }`}
                                      >
                                        {isCompleted ? (
                                          <CheckCircle2 className="w-4 h-4" />
                                        ) : (
                                          <Circle className="w-4 h-4" />
                                        )}
                                      </button>
                                    )}
                                    <span>{topic.name}</span>
                                  </div>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
                                      {tCount > 0
                                        ? `${toBengaliNumber(tCount)} প্রশ্ন`
                                        : 'স্লট প্রস্তুত'}
                                    </span>
                                    {tCount > 0 && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onOpenStudy(activeSubject.id, chapter.id, topic.id)
                                          }
                                          className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
                                        >
                                          অনুশীলন
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onStartMock(activeSubject.id, chapter.id, topic.id)
                                          }
                                          className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:underline cursor-pointer"
                                        >
                                          টেস্ট
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
