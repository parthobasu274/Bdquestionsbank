import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  XCircle,
} from 'lucide-react';
import { EXAM_TAG_LABELS } from '../data/syllabus';
import { OptionKey, QuestionRecord } from '../types/questionBank';
import { toBengaliNumber } from '../utils/bengaliDigits';
import { sanitizeText } from '../utils/sanitize';

interface QuestionCardProps {
  question: QuestionRecord;
  indexNumber: number;
  subjectName: string;
  chapterName: string;
  topicName: string;
  hideAnswerMode: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onSubmitReport: (
    questionId: string,
    reason: string,
    suggestedCorrection: string,
    reporterNote: string
  ) => void;
  onRecordStudy?: (question: QuestionRecord, isCorrect: boolean | null) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  indexNumber,
  subjectName,
  chapterName,
  topicName,
  hideAnswerMode,
  isBookmarked,
  onToggleBookmark,
  onSubmitReport,
  onRecordStudy,
}) => {
  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showExplanation, setShowExplanation] = useState(!hideAnswerMode);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('উত্তর ভুল আছে');
  const [suggestedCorrection, setSuggestedCorrection] = useState('');
  const [reporterNote, setReporterNote] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [recordedOnce, setRecordedOnce] = useState(false);

  const isAnswerVisible = !hideAnswerMode || revealed || selectedOption !== null;

  const handleOptionClick = (optKey: OptionKey) => {
    setSelectedOption(optKey);
    setRevealed(true);
    setShowExplanation(true);
    if (!recordedOnce && onRecordStudy) {
      setRecordedOnce(true);
      onRecordStudy(question, optKey === question.correct_answer);
    }
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = sanitizeText(reportReason, 150) || 'ভুল সংশোধন প্রস্তাব';
    const cleanSuggestion = sanitizeText(suggestedCorrection, 400);
    const cleanNote = sanitizeText(reporterNote, 600);
    if (!cleanSuggestion && !cleanNote) return;

    onSubmitReport(question.id, cleanReason, cleanSuggestion, cleanNote);
    setReportSubmitted(true);
    setReportOpen(false);
    setSuggestedCorrection('');
    setReporterNote('');
  };

  const examTagText = question.exam_tags.map((t) => EXAM_TAG_LABELS[t] || t).join(', ');

  return (
    <article className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
      {/* Unboxed Clean Metadata Kicker (Zero-Pill Discipline) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          <span className="font-mono-num font-semibold text-neutral-700 dark:text-neutral-200">
            প্রশ্ন {toBengaliNumber(indexNumber)}
          </span>
          <span aria-hidden="true"> · </span>
          <span>{subjectName}</span>
          <span aria-hidden="true"> · </span>
          <span>{chapterName}</span>
          <span aria-hidden="true"> · </span>
          <span>{topicName}</span>
          <span aria-hidden="true"> · </span>
          <span>{examTagText}</span>
          <span aria-hidden="true"> · </span>
          <span>{question.exam_name_or_ministry}</span>
          <span aria-hidden="true"> · </span>
          <span className="font-mono-num">{question.exam_year}</span>
          <span aria-hidden="true"> · </span>
          <span>সূত্র: {question.source_book}</span>
        </div>

        <button
          type="button"
          onClick={() => onToggleBookmark(question.id)}
          aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
          className={`min-h-[40px] min-w-[40px] p-2 rounded-lg border transition-colors shrink-0 cursor-pointer flex items-center justify-center ${
            isBookmarked
              ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
              : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Question Text */}
      <h3 className="text-[16.5px] sm:text-[18px] font-semibold text-neutral-900 dark:text-neutral-50 leading-[1.85] whitespace-pre-line">
        {question.question_text}
      </h3>

      {/* Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {question.options.map((opt) => {
          const isCorrect = opt.key === question.correct_answer;
          const isSelected = selectedOption === opt.key;

          let optionStyle =
            'border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#0F1714] text-neutral-800 dark:text-neutral-200 hover:border-emerald-700/50';

          if (isAnswerVisible) {
            if (isCorrect) {
              optionStyle =
                'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 font-medium';
            } else if (isSelected && !isCorrect) {
              optionStyle =
                'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200';
            }
          }

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => handleOptionClick(opt.key)}
              className={`min-h-[46px] w-full px-3.5 py-2.5 rounded-lg border text-left text-[15px] sm:text-[16px] leading-[1.7] flex items-center justify-between gap-3 transition-colors cursor-pointer ${optionStyle}`}
            >
              <span className="flex items-start gap-2.5">
                <span className="font-semibold shrink-0">({opt.key})</span>
                <span>{opt.text}</span>
              </span>

              {isAnswerVisible && isCorrect && (
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>সঠিক</span>
                </span>
              )}
              {isAnswerVisible && isSelected && !isCorrect && (
                <span className="flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-300 shrink-0">
                  <XCircle className="w-4 h-4" />
                  <span>ভুল</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Action Footer */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 dark:border-neutral-800">
        <div className="flex flex-wrap items-center gap-3">
          {hideAnswerMode && !isAnswerVisible ? (
            <button
              type="button"
              onClick={() => {
                setRevealed(true);
                setShowExplanation(true);
                if (!recordedOnce && onRecordStudy) {
                  setRecordedOnce(true);
                  onRecordStudy(question, null);
                }
              }}
              className="min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>উত্তর ও ব্যাখ্যা দেখুন</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (hideAnswerMode && isAnswerVisible) {
                  setRevealed(false);
                  setSelectedOption(null);
                  setShowExplanation(false);
                } else {
                  setShowExplanation((prev) => !prev);
                }
              }}
              className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {showExplanation ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>
                {hideAnswerMode
                  ? 'আবার লুকান'
                  : showExplanation
                    ? 'ব্যাখ্যা লুকান'
                    : 'ব্যাখ্যা দেখুন'}
              </span>
            </button>
          )}

          {isAnswerVisible && (
            <span className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              সঠিক উত্তর: ({question.correct_answer})
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {reportSubmitted || question.report_status === 'reported' ? (
            <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
              সংশোধন রিপোর্ট গৃহীত হয়েছে
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-red-700 dark:text-neutral-400 dark:hover:text-red-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>ভুল রিপোর্ট করুন</span>
            </button>
          )}
        </div>
      </div>

      {/* Explanation & Shortcut Panel */}
      {isAnswerVisible && showExplanation && (question.explanation || question.admin_review_note) && (
        <div className="p-4 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-2 text-[14.5px] sm:text-[15.5px] text-neutral-700 dark:text-neutral-300 leading-[1.82]">
          {question.explanation && (
            <div>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                ব্যাখ্যা ও সমাধান:{' '}
              </span>
              <span className="whitespace-pre-line">{question.explanation}</span>
            </div>
          )}
          {question.admin_review_note && (
            <div className="text-xs text-amber-800 dark:text-amber-300 pt-1 border-t border-neutral-200 dark:border-neutral-800">
              সম্পাদকীয় নোট: {question.admin_review_note}
            </div>
          )}
        </div>
      )}

      {/* Error Report Form */}
      {reportOpen && (
        <form
          onSubmit={handleReportSubmit}
          className="p-4 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-3"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            ভুল বা সংশোধন প্রস্তাব পাঠান
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-neutral-600 dark:text-neutral-300 mb-1">
                সমস্যার ধরন
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-neutral-900 dark:text-neutral-100"
              >
                <option value="উত্তর ভুল আছে">উত্তর ভুল আছে</option>
                <option value="বানান বা টাইপিং ত্রুটি">বানান বা টাইপিং ত্রুটি</option>
                <option value="ব্যাখ্যা অসম্পূর্ণ বা ভুল">ব্যাখ্যা অসম্পূর্ণ বা ভুল</option>
                <option value="অধ্যায় বা টপিক পরিবর্তন প্রয়োজন">অধ্যায় বা টপিক পরিবর্তন প্রয়োজন</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-neutral-600 dark:text-neutral-300 mb-1">
                প্রস্তাবিত সঠিক উত্তর / সংশোধন
              </label>
              <input
                type="text"
                value={suggestedCorrection}
                onChange={(e) => setSuggestedCorrection(e.target.value)}
                placeholder="যেমন: সঠিক উত্তর (খ) হবে"
                maxLength={300}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-neutral-600 dark:text-neutral-300 mb-1">
              বিস্তারিত মন্তব্য (সূত্রসহ)
            </label>
            <textarea
              rows={2}
              value={reporterNote}
              onChange={(e) => setReporterNote(e.target.value)}
              placeholder="সঠিক তথ্যের ব্যাখ্যা বা রেফারেন্স লিখুন..."
              maxLength={500}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141D1A] text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
            >
              রিপোর্ট জমা দিন
            </button>
          </div>
        </form>
      )}
    </article>
  );
};
