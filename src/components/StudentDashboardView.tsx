import React, { useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  LogIn,
  Play,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  ErrorReport,
  MockTestAttempt,
  QuestionRecord,
  StudyProgressRecord,
  SubjectNode,
} from '../types/questionBank';
import { formatTimeBengali, toBengaliNumber } from '../utils/bengaliDigits';

interface StudentDashboardViewProps {
  syllabus: SubjectNode[];
  questions: QuestionRecord[];
  mockHistory: MockTestAttempt[];
  studyProgress: StudyProgressRecord[];
  bookmarks: string[];
  myReports: ErrorReport[];
  onOpenAuth: () => void;
  onOpenStudy: (subjectId: string, chapterId?: string, topicId?: string) => void;
  onStartMock: (subjectId: string, chapterId?: string, topicId?: string) => void;
}

interface AggregatedStat {
  key: string;
  subjectId: string;
  chapterId?: string;
  topicId?: string;
  label: string;
  subLabel?: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracyPercent: number;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  syllabus,
  questions,
  mockHistory,
  studyProgress,
  bookmarks,
  myReports,
  onOpenAuth,
  onOpenStudy,
  onStartMock,
}) => {
  const { user, profile, role } = useAuth();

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
    const questionMap: Record<string, QuestionRecord> = {};
    for (const q of questions) {
      questionMap[q.id] = q;
    }
    return { subjectNames, chapterNames, topicNames, questionMap };
  }, [syllabus, questions]);

  const analytics = useMemo(() => {
    const subjectAcc: Record<string, AggregatedStat> = {};
    const topicAcc: Record<string, AggregatedStat> = {};

    const ensureSubject = (subjectId: string) => {
      if (!subjectAcc[subjectId]) {
        subjectAcc[subjectId] = {
          key: subjectId,
          subjectId,
          label: lookupMaps.subjectNames[subjectId] ?? subjectId,
          total: 0,
          correct: 0,
          wrong: 0,
          unanswered: 0,
          accuracyPercent: 0,
        };
      }
      return subjectAcc[subjectId];
    };

    const ensureTopic = (subjectId: string, chapterId: string, topicId: string) => {
      const k = `${subjectId}::${chapterId}::${topicId}`;
      if (!topicAcc[k]) {
        topicAcc[k] = {
          key: k,
          subjectId,
          chapterId,
          topicId,
          label: lookupMaps.topicNames[topicId] ?? topicId,
          subLabel: `${lookupMaps.subjectNames[subjectId] ?? subjectId} · ${
            lookupMaps.chapterNames[chapterId] ?? chapterId
          }`,
          total: 0,
          correct: 0,
          wrong: 0,
          unanswered: 0,
          accuracyPercent: 0,
        };
      }
      return topicAcc[k];
    };

    // Aggregate from mock test attempts (prefer stored topicBreakdown, else derive from answers)
    for (const attempt of mockHistory) {
      if (attempt.topicBreakdown && attempt.topicBreakdown.length > 0) {
        for (const row of attempt.topicBreakdown) {
          const sEntry = ensureSubject(row.subject);
          sEntry.total += row.total;
          sEntry.correct += row.correct;
          sEntry.wrong += row.wrong;
          sEntry.unanswered += row.unanswered;

          const tEntry = ensureTopic(row.subject, row.chapter, row.topic);
          tEntry.total += row.total;
          tEntry.correct += row.correct;
          tEntry.wrong += row.wrong;
          tEntry.unanswered += row.unanswered;
        }
      } else {
        for (const qId of attempt.questionIds) {
          const q = lookupMaps.questionMap[qId];
          if (!q) continue;
          const chosen = attempt.answers?.[qId] ?? null;
          const sEntry = ensureSubject(q.subject);
          const tEntry = ensureTopic(q.subject, q.chapter, q.topic);
          sEntry.total += 1;
          tEntry.total += 1;
          if (!chosen) {
            sEntry.unanswered += 1;
            tEntry.unanswered += 1;
          } else if (chosen === q.correct_answer) {
            sEntry.correct += 1;
            tEntry.correct += 1;
          } else {
            sEntry.wrong += 1;
            tEntry.wrong += 1;
          }
        }
      }
    }

    // Include practice card attempts from studyProgress
    for (const prog of studyProgress) {
      const answeredCount = prog.correctCount + prog.wrongCount;
      if (answeredCount <= 0) continue;
      const sEntry = ensureSubject(prog.subjectId);
      sEntry.total += answeredCount;
      sEntry.correct += prog.correctCount;
      sEntry.wrong += prog.wrongCount;

      if (prog.topicId) {
        const tEntry = ensureTopic(prog.subjectId, prog.chapterId, prog.topicId);
        tEntry.total += answeredCount;
        tEntry.correct += prog.correctCount;
        tEntry.wrong += prog.wrongCount;
      }
    }

    const finalize = (list: AggregatedStat[]) =>
      list
        .map((item) => {
          const attempted = item.correct + item.wrong;
          const denom = attempted > 0 ? attempted : item.total;
          const accuracy = denom > 0 ? Math.round((item.correct / denom) * 100) : 0;
          return { ...item, accuracyPercent: accuracy };
        })
        .filter((item) => item.total > 0);

    const subjectStats = finalize(Object.values(subjectAcc)).sort(
      (a, b) => a.accuracyPercent - b.accuracyPercent
    );
    const topicStats = finalize(Object.values(topicAcc));

    const weakTopics = topicStats
      .filter((t) => t.wrong > 0 || t.accuracyPercent < 65)
      .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.wrong - a.wrong)
      .slice(0, 8);

    const strongTopics = topicStats
      .filter((t) => t.correct > 0 && t.accuracyPercent >= 75)
      .sort((a, b) => b.accuracyPercent - a.accuracyPercent || b.correct - a.correct)
      .slice(0, 6);

    const completedTopicIds = new Set(
      studyProgress.filter((p) => p.completed && p.topicId).map((p) => p.topicId)
    );
    const studiedTopicIds = new Set(
      studyProgress.filter((p) => p.studiedCount > 0 && p.topicId).map((p) => p.topicId)
    );

    const avgAccuracy =
      mockHistory.length > 0
        ? Math.round(
            mockHistory.reduce((acc, item) => acc + item.accuracyPercent, 0) / mockHistory.length
          )
        : 0;

    return {
      subjectStats,
      weakTopics,
      strongTopics,
      completedTopicCount: completedTopicIds.size,
      studiedTopicCount: studiedTopicIds.size,
      avgAccuracy,
    };
  }, [mockHistory, studyProgress, lookupMaps]);

  const totalSyllabusTopics = useMemo(
    () =>
      syllabus.reduce(
        (acc, s) => acc + s.chapters.reduce((cAcc, c) => cAcc + c.topics.length, 0),
        0
      ),
    [syllabus]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header & Account Status */}
      <section className="pb-5 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
            {user
              ? `${profile?.displayName || user.displayName || 'শিক্ষার্থী'} · ${
                  role === 'admin' ? 'অ্যাডমিন অ্যাকাউন্ট' : 'শিক্ষার্থী অ্যাকাউন্ট'
                }`
              : 'অতিথি মোড (ডিভাইসে সংরক্ষিত)'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-1">
            শিক্ষার্থী ড্যাশবোর্ড ও দুর্বলতা বিশ্লেষণ
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            আপনার পঠিত টপিক, মক টেস্ট ফলাফল এবং বিষয়ভিত্তিক দুর্বলতা নির্ণয় এক নজরে।
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-2 self-start sm:self-auto cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>ক্লাউড সিঙ্কের জন্য সাইন ইন</span>
          </button>
        )}
      </section>

      {!user && (
        <section className="p-5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
              আপনার অগ্রগতি ক্লাউডে সংরক্ষণ করুন
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              সাইন ইন করলে আপনার মক টেস্ট ইতিহাস, পঠিত টপিক, বুকমার্ক এবং দুর্বলতা বিশ্লেষণ যেকোনো ডিভাইস থেকে নিরাপদভাবে ফিরে পাবেন।
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white shrink-0 cursor-pointer"
          >
            সাইন ইন / নিবন্ধন
          </button>
        </section>
      )}

      {/* Key Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>মোট মক টেস্ট</span>
            <BarChart3 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-2">
            {toBengaliNumber(mockHistory.length)}টি
          </p>
        </div>

        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>গড় নির্ভুলতা</span>
            <Target className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-emerald-800 dark:text-emerald-400 mt-2">
            {toBengaliNumber(analytics.avgAccuracy)}%
          </p>
        </div>

        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>পঠিত / সম্পন্ন টপিক</span>
            <BookOpen className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-2">
            {toBengaliNumber(analytics.studiedTopicCount)} / {toBengaliNumber(totalSyllabusTopics)}
          </p>
          {analytics.completedTopicCount > 0 && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
              সম্পন্ন চিহ্নিত: {toBengaliNumber(analytics.completedTopicCount)}টি
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>সংরক্ষিত বুকমার্ক</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-mono-num text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-2">
            {toBengaliNumber(bookmarks.length)}টি
          </p>
        </div>
      </section>

      {/* Performance & Weakness Analysis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weak Areas */}
        <div className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <h2 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
              <span>দুর্বল অধ্যায় ও টপিক (অগ্রাধিকার তালিকা)</span>
            </h2>
          </div>

          {analytics.weakTopics.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                {mockHistory.length === 0 && studyProgress.length === 0
                  ? 'এখনো পর্যাপ্ত অনুশীলন বা মক টেস্টের তথ্য নেই। অন্তত একটি মক টেস্ট দিলে আপনার দুর্বল টপিক এখানে স্বয়ংক্রিয়ভাবে চিহ্নিত হবে।'
                  : 'অভিনন্দন! আপনার সাম্প্রতিক অনুশীলনে বড় কোনো দুর্বল টপিক পাওয়া যায়নি।'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {analytics.weakTopics.map((item) => (
                <div
                  key={item.key}
                  className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-white">
                      {item.label}
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">
                      {item.subLabel}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-0.5">
                      <span className="font-mono-num font-semibold text-red-700 dark:text-red-300">
                        নির্ভুলতা: {toBengaliNumber(item.accuracyPercent)}%
                      </span>
                      <span className="font-mono-num text-neutral-600 dark:text-neutral-400">
                        সঠিক: {toBengaliNumber(item.correct)} · ভুল: {toBengaliNumber(item.wrong)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenStudy(item.subjectId, item.chapterId, item.topicId)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 cursor-pointer"
                    >
                      অনুশীলন
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartMock(item.subjectId, item.chapterId, item.topicId)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>টেস্ট</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subject Breakdown & Strong Areas */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <BarChart3 className="w-4 h-4 text-emerald-700" />
              <span>বিষয়ভিত্তিক দক্ষতা</span>
            </h2>

            {analytics.subjectStats.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                মক টেস্ট বা প্রশ্ন অনুশীলন শুরু করলে বিষয়ভিত্তিক পরিসংখ্যান দেখা যাবে।
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.subjectStats.map((subj) => (
                  <div key={subj.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {subj.label}
                      </span>
                      <span className="font-mono-num font-semibold text-neutral-700 dark:text-neutral-300">
                        {toBengaliNumber(subj.accuracyPercent)}% ({toBengaliNumber(subj.correct)}/
                        {toBengaliNumber(subj.correct + subj.wrong || subj.total)})
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          subj.accuracyPercent >= 75
                            ? 'bg-emerald-600'
                            : subj.accuracyPercent >= 50
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.max(4, subj.accuracyPercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {analytics.strongTopics.length > 0 && (
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>শক্তিশালী টপিকসমূহ</span>
              </h2>
              <div className="space-y-2">
                {analytics.strongTopics.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 text-xs sm:text-sm py-1.5"
                  >
                    <span className="text-neutral-800 dark:text-neutral-200 truncate">
                      {item.label}
                    </span>
                    <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {toBengaliNumber(item.accuracyPercent)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Mock History & My Reports */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <Clock className="w-4 h-4 text-emerald-700" />
            <span>সম্পন্ন মক টেস্ট ইতিহাস</span>
          </h2>

          {mockHistory.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              এখনো কোনো মক টেস্ট সম্পন্ন হয়নি।
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {mockHistory.slice(0, 15).map((attempt) => (
                <div
                  key={attempt.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {attempt.title}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {attempt.createdAt} · প্রশ্ন {toBengaliNumber(attempt.totalQuestions)}টি · সময়{' '}
                      {formatTimeBengali(attempt.timeSpentSeconds)}
                    </div>
                  </div>
                  <div className="font-mono-num text-sm font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                    {toBengaliNumber(attempt.score)} / {toBengaliNumber(attempt.maxScore)} (
                    {toBengaliNumber(attempt.accuracyPercent)}%)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>আমার পাঠানো ভুল রিপোর্ট</span>
          </h2>

          {myReports.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              আপনার কোনো ভুল রিপোর্ট এখনো জমা পড়েনি।
            </p>
          ) : (
            <div className="space-y-3">
              {myReports.slice(0, 10).map((rep) => (
                <div
                  key={rep.id}
                  className="p-3 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {rep.reason}
                    </span>
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        rep.status === 'resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : rep.status === 'dismissed'
                            ? 'text-neutral-500'
                            : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {rep.status === 'resolved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {rep.status === 'pending'
                        ? 'অপেক্ষমাণ'
                        : rep.status === 'ai_reviewed'
                          ? 'AI পর্যালোচিত'
                          : rep.status === 'resolved'
                            ? 'সংশোধিত'
                            : 'বাতিল'}
                    </span>
                  </div>
                  {rep.questionSnapshot && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {rep.questionSnapshot}
                    </p>
                  )}
                  {rep.adminNote && (
                    <p className="text-xs text-emerald-800 dark:text-emerald-300">
                      অ্যাডমিন নোট: {rep.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
