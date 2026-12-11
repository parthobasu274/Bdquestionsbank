import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  FolderPlus,
  Loader2,
  Lock,
  PlusCircle,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { EXAM_TAG_LABELS } from '../data/syllabus';
import {
  AiReportReview,
  AppGlobalSettings,
  ErrorReport,
  ExamTag,
  OptionKey,
  QuestionRecord,
  SubjectNode,
} from '../types/questionBank';
import { toBengaliNumber } from '../utils/bengaliDigits';
import {
  autoClassifyQuestion,
  isDuplicateQuestion,
  safeSliceBatch,
} from '../utils/classifier';
import { sanitizeSearchQuery, sanitizeText } from '../utils/sanitize';
import { sanitizeNewQuestion } from '../utils/storage';

interface AdminReviewViewProps {
  syllabus: SubjectNode[];
  questions: QuestionRecord[];
  reports: ErrorReport[];
  globalSettings: AppGlobalSettings;
  onPatchQuestion: (questionId: string, patch: Partial<QuestionRecord>) => Promise<void> | void;
  onUpdateReportStatus: (
    reportId: string,
    status: ErrorReport['status'],
    adminNote?: string,
    aiReview?: AiReportReview
  ) => Promise<void> | void;
  onAppendQuestions: (newQuestions: QuestionRecord[]) => Promise<void> | void;
  onAddCustomTopic: (
    subjectId: string,
    chapterId: string,
    topicName: string
  ) => Promise<void> | void;
  onSaveGlobalSettings: (next: AppGlobalSettings) => Promise<void> | void;
  onResetLocalData: () => void;
  onOpenAuth: () => void;
}

type AdminSubTab = 'reports' | 'add' | 'topics' | 'maintenance' | 'backup';
type ReportFilter = 'all' | 'pending' | 'ai_reviewed' | 'resolved' | 'dismissed';

export const AdminReviewView: React.FC<AdminReviewViewProps> = ({
  syllabus,
  questions,
  reports,
  globalSettings,
  onPatchQuestion,
  onUpdateReportStatus,
  onAppendQuestions,
  onAddCustomTopic,
  onSaveGlobalSettings,
  onResetLocalData,
  onOpenAuth,
}) => {
  const { user, isAdmin, isEmailVerified, getIdToken, resendVerificationEmail } = useAuth();

  const [subTab, setSubTab] = useState<AdminSubTab>('reports');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('all');
  const [editingQuestion, setEditingQuestion] = useState<QuestionRecord | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [aiLoadingReportId, setAiLoadingReportId] = useState<string | null>(null);
  const [aiErrorByReportId, setAiErrorByReportId] = useState<Record<string, string>>({});
  const [savingAction, setSavingAction] = useState<boolean>(false);

  // Maintenance Tools State
  const [maintMode, setMaintMode] = useState<boolean>(globalSettings.maintenanceMode);
  const [maintNotice, setMaintNotice] = useState<string>(globalSettings.maintenanceNotice);
  const [maintSearchQuery, setMaintSearchQuery] = useState<string>('');

  // Single Question Form State
  const [newQText, setNewQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctKey, setCorrectKey] = useState<OptionKey>('ক');
  const [newExplanation, setNewExplanation] = useState('');
  const [newSubject, setNewSubject] = useState(syllabus[0]?.id ?? 'bangla');
  const [newChapter, setNewChapter] = useState(syllabus[0]?.chapters[0]?.id ?? 'bn_ch_01');
  const [newTopic, setNewTopic] = useState(
    syllabus[0]?.chapters[0]?.topics[0]?.id ?? 'bn_t_01_01'
  );
  const [newExamTag, setNewExamTag] = useState<ExamTag>('BCS');
  const [newYear, setNewYear] = useState('২০২৫');
  const [newMinistry, setNewMinistry] = useState('নতুন প্রশ্নব্যাংক');
  const [newSource, setNewSource] = useState('স্ব-সংযোজিত');
  const [classifyHint, setClassifyHint] = useState('');

  // Batch JSON Import State
  const [batchJson, setBatchJson] = useState('');

  // Custom Topic State
  const [topicSubjId, setTopicSubjId] = useState(syllabus[0]?.id ?? 'bangla');
  const [topicChapId, setTopicChapId] = useState(syllabus[0]?.chapters[0]?.id ?? 'bn_ch_01');
  const [customTopicName, setCustomTopicName] = useState('');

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

  const questionMap = useMemo(() => {
    const map: Record<string, QuestionRecord> = {};
    for (const q of questions) {
      map[q.id] = q;
    }
    return map;
  }, [questions]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const pendingOrAiCount = useMemo(
    () => reports.filter((r) => r.status === 'pending' || r.status === 'ai_reviewed').length,
    [reports]
  );

  const maintSearchResults = useMemo(() => {
    const qText = sanitizeSearchQuery(maintSearchQuery).toLowerCase();
    if (!qText) return questions.slice(0, 12);
    return questions
      .filter(
        (q) =>
          q.id.toLowerCase().includes(qText) ||
          q.question_text.toLowerCase().includes(qText) ||
          q.explanation.toLowerCase().includes(qText)
      )
      .slice(0, 20);
  }, [questions, maintSearchQuery]);

  const chaptersForNew = useMemo(
    () => syllabus.find((s) => s.id === newSubject)?.chapters ?? [],
    [syllabus, newSubject]
  );

  const topicsForNew = useMemo(
    () => chaptersForNew.find((c) => c.id === newChapter)?.topics ?? [],
    [chaptersForNew, newChapter]
  );

  const chaptersForCustomTopic = useMemo(
    () => syllabus.find((s) => s.id === topicSubjId)?.chapters ?? [],
    [syllabus, topicSubjId]
  );

  const chaptersForEdit = useMemo(() => {
    if (!editingQuestion) return [];
    return syllabus.find((s) => s.id === editingQuestion.subject)?.chapters ?? [];
  }, [syllabus, editingQuestion]);

  const topicsForEdit = useMemo(() => {
    if (!editingQuestion) return [];
    return chaptersForEdit.find((c) => c.id === editingQuestion.chapter)?.topics ?? [];
  }, [chaptersForEdit, editingQuestion]);

  // Strict Verified Admin Gate
  if (!user || !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            {user ? <ShieldAlert className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
            অ্যাডমিন ও সংশোধন প্যানেল সংরক্ষিত
          </h1>
          {!user ? (
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              ভুল রিপোর্ট যাচাই, Gemini AI দিয়ে পর্যালোচনা, লাইভ প্রশ্ন সংশোধন এবং রক্ষণাবেক্ষণ টুল ব্যবহারের জন্য অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            </p>
          ) : !isEmailVerified ? (
            <div className="space-y-3">
              <p className="text-sm text-amber-800 dark:text-amber-300">
                আপনার অ্যাকাউন্টের ইমেইল ({user.email}) এখনো যাচাই করা হয়নি। অ্যাডমিন প্রবেশাধিকারের জন্য ইমেইল ভেরিফিকেশন সম্পন্ন করুন অথবা Google দিয়ে সাইন ইন করুন।
              </p>
              <button
                type="button"
                onClick={() => void resendVerificationEmail()}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-amber-400 text-amber-800 dark:text-amber-200 cursor-pointer"
              >
                ভেরিফিকেশন ইমেইল পাঠান
              </button>
            </div>
          ) : (
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              বর্তমান অ্যাকাউন্টটি (<span className="font-medium">{user.email}</span>) শিক্ষার্থী হিসেবে যুক্ত আছে। প্রশ্ন সংশোধন ও AI রিভিউ শুধুমাত্র অ্যাডমিন অ্যাকাউন্টের জন্য অনুমোদিত।
            </p>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
            >
              {user ? 'অ্যাকাউন্ট পরিবর্তন করুন' : 'অ্যাডমিন সাইন ইন করুন'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRequestAiReview = async (rep: ErrorReport, targetQ: QuestionRecord) => {
    setAiErrorByReportId((prev) => ({ ...prev, [rep.id]: '' }));
    setAiLoadingReportId(rep.id);

    try {
      const token = await getIdToken(true);
      if (!token) {
        setAiErrorByReportId((prev) => ({
          ...prev,
          [rep.id]: 'সেশন টোকেন পাওয়া যায়নি। অনুগ্রহ করে আবার সাইন ইন করুন।',
        }));
        return;
      }

      const response = await fetch('/api/admin/review-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionId: targetQ.id,
          questionText: targetQ.question_text,
          options: targetQ.options,
          correctAnswer: targetQ.correct_answer,
          explanation: targetQ.explanation,
          reason: rep.reason,
          suggestedCorrection: rep.suggestedCorrection,
          reporterNote: rep.reporterNote,
          subjectLabel: lookupMaps.subjectNames[targetQ.subject] ?? targetQ.subject,
          chapterLabel: lookupMaps.chapterNames[targetQ.chapter] ?? targetQ.chapter,
          topicLabel: lookupMaps.topicNames[targetQ.topic] ?? targetQ.topic,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        review?: AiReportReview;
      };

      if (!response.ok || !data.ok || !data.review) {
        setAiErrorByReportId((prev) => ({
          ...prev,
          [rep.id]: data.error || 'Gemini AI রিভিউ সম্পন্ন করা যায়নি।',
        }));
        return;
      }

      await onUpdateReportStatus(rep.id, 'ai_reviewed', rep.adminNote, data.review);
      setStatusMessage('Gemini AI যাচাই সম্পন্ন হয়েছে। নিচের পরামর্শ সরাসরি বা সম্পাদনা করে অনুমোদন করুন।');
    } catch {
      setAiErrorByReportId((prev) => ({
        ...prev,
        [rep.id]: 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। কিছুক্ষণ পর চেষ্টা করুন।',
      }));
    } finally {
      setAiLoadingReportId(null);
    }
  };

  const handleApproveAiSuggestionDirectly = async (
    rep: ErrorReport,
    targetQ: QuestionRecord,
    aiReview: AiReportReview
  ) => {
    setSavingAction(true);
    try {
      const nextQuestionText =
        sanitizeText(aiReview.suggestedQuestionText, 1500) || targetQ.question_text;
      const nextOptions =
        aiReview.suggestedOptions && aiReview.suggestedOptions.length === 4
          ? aiReview.suggestedOptions.map((o) => ({
              key: o.key,
              text: sanitizeText(o.text, 400),
            }))
          : targetQ.options;
      const nextAnswer = aiReview.suggestedCorrectAnswer ?? targetQ.correct_answer;
      const nextExplanation =
        sanitizeText(aiReview.suggestedExplanation, 3000) || targetQ.explanation;
      const note =
        sanitizeText(aiReview.analysisSummary, 400) ||
        'Gemini AI পরামর্শ সরাসরি অনুমোদিত ও হালনাগাদ করা হয়েছে।';

      await onPatchQuestion(targetQ.id, {
        question_text: nextQuestionText,
        options: nextOptions,
        correct_answer: nextAnswer,
        explanation: nextExplanation,
        admin_review_note: note,
        report_status: 'resolved',
      });

      await onUpdateReportStatus(rep.id, 'resolved', note, aiReview);
      setStatusMessage('AI-এর পরামর্শ সরাসরি অনুমোদন করে প্রশ্নব্যাংকে লাইভ হালনাগাদ করা হয়েছে।');
    } finally {
      setSavingAction(false);
    }
  };

  const handleOpenCustomEditWithAi = (
    rep: ErrorReport,
    targetQ: QuestionRecord,
    aiReview?: AiReportReview
  ) => {
    const prefilled: QuestionRecord = {
      ...targetQ,
      question_text: aiReview?.suggestedQuestionText || targetQ.question_text,
      options:
        aiReview?.suggestedOptions && aiReview.suggestedOptions.length === 4
          ? aiReview.suggestedOptions
          : targetQ.options,
      correct_answer: aiReview?.suggestedCorrectAnswer || targetQ.correct_answer,
      explanation: aiReview?.suggestedExplanation || targetQ.explanation,
      admin_review_note:
        aiReview?.analysisSummary?.slice(0, 300) || targetQ.admin_review_note || '',
    };
    setEditingQuestion(prefilled);
    setActiveReportId(rep.id);
  };

  const handleAutoClassifySingle = () => {
    const combinedOptions = `${optA} ${optB} ${optC} ${optD}`;
    const result = autoClassifyQuestion(newQText, combinedOptions, newExplanation, syllabus);
    setNewSubject(result.subject);
    setNewChapter(result.chapter);
    setNewTopic(result.topic);

    const subjName = syllabus.find((s) => s.id === result.subject)?.name ?? result.subject;
    const chapName =
      syllabus
        .find((s) => s.id === result.subject)
        ?.chapters.find((c) => c.id === result.chapter)?.name ?? result.chapter;
    setClassifyHint(
      `স্বয়ংক্রিয় শ্রেণিবিন্যাস: ${subjName} → ${chapName} (${
        result.matchedKeywords.length
          ? `মিলেছে: ${result.matchedKeywords.join(', ')}`
          : 'সাধারণ প্যাটার্ন'
      })`
    );
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim()) return;

    if (isDuplicateQuestion(newQText, questions)) {
      setStatusMessage('এই প্রশ্নটি ইতিমধ্যেই প্রশ্নব্যাংকে রয়েছে (ডুপ্লিকেট প্রতিরোধ)।');
      return;
    }

    const built = sanitizeNewQuestion({
      subject: newSubject,
      chapter: newChapter,
      topic: newTopic,
      exam_tags: [newExamTag],
      exam_year: newYear,
      exam_name_or_ministry: newMinistry,
      question_text: newQText,
      options: [
        { key: 'ক', text: optA },
        { key: 'খ', text: optB },
        { key: 'গ', text: optC },
        { key: 'ঘ', text: optD },
      ],
      correct_answer: correctKey,
      explanation: newExplanation,
      source_book: newSource,
    });

    if (!built) return;
    await onAppendQuestions([built]);
    setNewQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setNewExplanation('');
    setClassifyHint('');
    setStatusMessage('নতুন প্রশ্নটি মূল সূচিপত্র অক্ষুণ্ণ রেখে ক্লাউড ও প্রশ্নব্যাংকে যুক্ত হয়েছে।');
  };

  const handleBatchImport = async () => {
    try {
      const parsed = JSON.parse(batchJson);
      if (!Array.isArray(parsed)) {
        setStatusMessage('সঠিক JSON অ্যারে ফরম্যাট প্রদান করুন।');
        return;
      }

      const bounded = safeSliceBatch(parsed);
      const validNew: QuestionRecord[] = [];
      let duplicateSkipped = 0;

      for (let i = 0; i < bounded.length; i += 1) {
        const raw = bounded[i] as Partial<QuestionRecord>;
        const text = sanitizeText(raw.question_text, 1500);
        if (!text) continue;

        if (
          isDuplicateQuestion(text, questions) ||
          isDuplicateQuestion(text, validNew)
        ) {
          duplicateSkipped += 1;
          continue;
        }

        const optStr = Array.isArray(raw.options)
          ? raw.options.map((o) => o?.text ?? '').join(' ')
          : '';
        const auto = autoClassifyQuestion(
          text,
          optStr,
          sanitizeText(raw.explanation, 2000),
          syllabus
        );

        const sanitized = sanitizeNewQuestion(
          {
            ...raw,
            subject: raw.subject || auto.subject,
            chapter: raw.chapter || auto.chapter,
            topic: raw.topic || auto.topic,
          },
          i + 1
        );

        if (sanitized) {
          validNew.push(sanitized);
        }
      }

      if (validNew.length > 0) {
        await onAppendQuestions(validNew);
      }
      setBatchJson('');
      setStatusMessage(
        `ব্যাচ আমদানি সম্পন্ন: ${toBengaliNumber(validNew.length)}টি নতুন প্রশ্ন যুক্ত হয়েছে এবং ${toBengaliNumber(duplicateSkipped)}টি ডুপ্লিকেট বাদ দেওয়া হয়েছে।`
      );
    } catch {
      setStatusMessage('JSON পার্স করা যায়নি। অনুগ্রহ করে ফরম্যাট যাচাই করুন।');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    setSavingAction(true);
    try {
      const cleanNote =
        sanitizeText(editingQuestion.admin_review_note, 500) ||
        'অ্যাডমিন কর্তৃক যাচাই ও সংশোধিত হয়েছে।';

      await onPatchQuestion(editingQuestion.id, {
        subject: editingQuestion.subject,
        chapter: editingQuestion.chapter,
        topic: editingQuestion.topic,
        question_text: sanitizeText(editingQuestion.question_text, 1500),
        options: editingQuestion.options.map((o) => ({
          key: o.key,
          text: sanitizeText(o.text, 400),
        })),
        correct_answer: editingQuestion.correct_answer,
        explanation: sanitizeText(editingQuestion.explanation, 3000),
        admin_review_note: cleanNote,
        report_status: 'resolved',
      });

      if (activeReportId) {
        const rep = reports.find((r) => r.id === activeReportId);
        await onUpdateReportStatus(activeReportId, 'resolved', cleanNote, rep?.aiReview);
      }

      setEditingQuestion(null);
      setActiveReportId(null);
      setStatusMessage('প্রশ্নটি নিরাপদভাবে সংশোধন ও অনুমোদন করা হয়েছে।');
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveMaintenanceSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAction(true);
    try {
      await onSaveGlobalSettings({
        maintenanceMode: maintMode,
        maintenanceNotice: sanitizeText(maintNotice, 500),
        updatedAtIso: new Date().toISOString(),
        updatedBy: user.email || user.uid,
      });
      setStatusMessage('প্ল্যাটফর্ম রক্ষণাবেক্ষণ বার্তা ও সেটিংস সংরক্ষিত হয়েছে।');
    } finally {
      setSavingAction(false);
    }
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      totalQuestions: questions.length,
      syllabus,
      questions,
      reports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prostuti_kosh_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('সম্পূর্ণ প্রশ্নব্যাংক ও সূচিপত্র JSON আকারে ডাউনলোড হয়েছে।');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
            যাচাইকৃত অ্যাডমিন: {user.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mt-0.5">
            অ্যাডমিন রিভিউ, নোটিফিকেশন ও রক্ষণাবেক্ষণ
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            ভুল রিপোর্ট নোটিফিকেশন, Gemini AI দিয়ে বিশ্লেষণ ও সংশোধন, এবং লাইভ প্রশ্নব্যাংক রক্ষণাবেক্ষণ।
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
        {[
          {
            id: 'reports' as const,
            label: `নোটিফিকেশন ও রিপোর্ট (${toBengaliNumber(pendingOrAiCount)})`,
          },
          { id: 'add' as const, label: 'নতুন প্রশ্ন ও ব্যাচ সংযোজন' },
          { id: 'topics' as const, label: 'নতুন উপ-টপিক যোগ' },
          { id: 'maintenance' as const, label: 'রক্ষণাবেক্ষণ ও লাইভ এডিটর' },
          { id: 'backup' as const, label: 'ব্যাকআপ ও এক্সপোর্ট' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-emerald-800 text-white dark:bg-emerald-700'
                : 'bg-white dark:bg-[#141D1A] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="text-xs font-semibold underline cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Question Editor Modal/Inline Drawer */}
      {editingQuestion && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-white dark:bg-[#141D1A] border border-emerald-300 dark:border-emerald-700 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
              কাস্টম সম্পাদনা ও অনুমোদন (ID: {editingQuestion.id})
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingQuestion(null);
                setActiveReportId(null);
              }}
              className="text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
            >
              বাতিল করুন
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={editingQuestion.subject}
              onChange={(e) => {
                const sId = e.target.value;
                const firstCh = syllabus.find((s) => s.id === sId)?.chapters[0];
                setEditingQuestion({
                  ...editingQuestion,
                  subject: sId,
                  chapter: firstCh?.id ?? '',
                  topic: firstCh?.topics[0]?.id ?? '',
                });
              }}
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            >
              {syllabus.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={editingQuestion.chapter}
              onChange={(e) => {
                const cId = e.target.value;
                const firstTp = chaptersForEdit.find((c) => c.id === cId)?.topics[0];
                setEditingQuestion({
                  ...editingQuestion,
                  chapter: cId,
                  topic: firstTp?.id ?? '',
                });
              }}
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            >
              {chaptersForEdit.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={editingQuestion.topic}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, topic: e.target.value })
              }
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            >
              {topicsForEdit.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              প্রশ্ন
            </label>
            <textarea
              rows={2}
              value={editingQuestion.question_text}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, question_text: e.target.value })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {editingQuestion.options.map((opt, idx) => (
              <div key={opt.key}>
                <label className="block text-xs text-neutral-500 mb-1">অপশন ({opt.key})</label>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => {
                    const nextOpts = editingQuestion.options.slice();
                    nextOpts[idx] = { ...opt, text: e.target.value };
                    setEditingQuestion({ ...editingQuestion, options: nextOpts });
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                সঠিক উত্তর
              </label>
              <select
                value={editingQuestion.correct_answer}
                onChange={(e) =>
                  setEditingQuestion({
                    ...editingQuestion,
                    correct_answer: e.target.value as OptionKey,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                <option value="ক">ক</option>
                <option value="খ">খ</option>
                <option value="গ">গ</option>
                <option value="ঘ">ঘ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                অ্যাডমিন রিভিউ নোট
              </label>
              <input
                type="text"
                value={editingQuestion.admin_review_note}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, admin_review_note: e.target.value })
                }
                placeholder="সংশোধনের কারণ লিখুন..."
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              ব্যাখ্যা ও সমাধান
            </label>
            <textarea
              rows={3}
              value={editingQuestion.explanation}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, explanation: e.target.value })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              disabled={savingAction}
              className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white disabled:opacity-50 cursor-pointer"
            >
              {activeReportId ? 'সংশোধনসহ অনুমোদন করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: Notification Center & Gemini AI Assisted Error Reports */}
      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all' as const, label: `সব (${toBengaliNumber(reports.length)})` },
                {
                  id: 'pending' as const,
                  label: `অপেক্ষমাণ (${toBengaliNumber(reports.filter((r) => r.status === 'pending').length)})`,
                },
                {
                  id: 'ai_reviewed' as const,
                  label: `AI পর্যালোচিত (${toBengaliNumber(reports.filter((r) => r.status === 'ai_reviewed').length)})`,
                },
                {
                  id: 'resolved' as const,
                  label: `সংশোধিত (${toBengaliNumber(reports.filter((r) => r.status === 'resolved').length)})`,
                },
                {
                  id: 'dismissed' as const,
                  label: `বাতিল (${toBengaliNumber(reports.filter((r) => r.status === 'dismissed').length)})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReportFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    reportFilter === f.id
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-8 text-center space-y-2">
              <p className="text-base font-medium text-neutral-800 dark:text-neutral-200">
                এই তালিকায় কোনো ভুল রিপোর্ট নেই।
              </p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                শিক্ষার্থীরা অনুশীলন করার সময় কোনো প্রশ্নে ভুল রিপোর্ট করলে এখানে নোটিফিকেশন দেখা যাবে।
              </p>
            </div>
          ) : (
            filteredReports.map((rep) => {
              const targetQ = questionMap[rep.questionId];
              const isAiBusy = aiLoadingReportId === rep.id;
              const aiErr = aiErrorByReportId[rep.id];

              return (
                <div
                  key={rep.id}
                  className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>
                      ধরন: <strong className="text-neutral-800 dark:text-neutral-200">{rep.reason}</strong>
                      {' · '}
                      {rep.createdAt}
                      {rep.reporterName ? ` · রিপোর্টার: ${rep.reporterName}` : ''}
                    </span>
                    <span
                      className={`font-semibold ${
                        rep.status === 'pending'
                          ? 'text-amber-700 dark:text-amber-300'
                          : rep.status === 'ai_reviewed'
                            ? 'text-blue-700 dark:text-blue-300'
                            : rep.status === 'resolved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-neutral-500'
                      }`}
                    >
                      {rep.status === 'pending'
                        ? 'পর্যালোচনা বাকি'
                        : rep.status === 'ai_reviewed'
                          ? 'AI পর্যালোচিত — অনুমোদনের অপেক্ষায়'
                          : rep.status === 'resolved'
                            ? 'সংশোধিত ও অনুমোদিত'
                            : 'বাতিল'}
                    </span>
                  </div>

                  {targetQ ? (
                    <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 space-y-2">
                      <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {targetQ.question_text}
                      </div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400">
                        বর্তমান সঠিক উত্তর: <strong>({targetQ.correct_answer})</strong>{' '}
                        {targetQ.options.find((o) => o.key === targetQ.correct_answer)?.text ?? ''}
                      </div>
                    </div>
                  ) : rep.questionSnapshot ? (
                    <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#0F1714] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-700 dark:text-neutral-300">
                      {rep.questionSnapshot}
                    </div>
                  ) : null}

                  <div className="space-y-1 text-sm">
                    {rep.suggestedCorrection && (
                      <p className="text-neutral-700 dark:text-neutral-300">
                        <span className="font-semibold">প্রস্তাবিত সংশোধন: </span>
                        {rep.suggestedCorrection}
                      </p>
                    )}
                    {rep.reporterNote && (
                      <p className="text-neutral-600 dark:text-neutral-400">
                        <span className="font-semibold">মন্তব্য: </span>
                        {rep.reporterNote}
                      </p>
                    )}
                    {rep.adminNote && (
                      <p className="text-emerald-800 dark:text-emerald-300 text-xs">
                        <span className="font-semibold">অ্যাডমিন নোট: </span>
                        {rep.adminNote}
                      </p>
                    )}
                  </div>

                  {aiErr && (
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{aiErr}</span>
                    </div>
                  )}

                  {/* Gemini AI Analysis Card */}
                  {rep.aiReview && (
                    <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/70 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                          <Bot className="w-4 h-4" />
                          <span>Gemini AI পর্যালোচনা ও প্রস্তাবনা</span>
                        </div>
                        <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          ফলাফল:{' '}
                          {rep.aiReview.verdict === 'confirmed_error'
                            ? 'ভুল শনাক্ত হয়েছে'
                            : rep.aiReview.verdict === 'no_error_found'
                              ? 'বর্তমান উত্তর সঠিক'
                              : 'আরও যাচাই প্রয়োজন'}{' '}
                          ({rep.aiReview.confidence === 'high' ? 'উচ্চ নিশ্চয়তা' : rep.aiReview.confidence === 'medium' ? 'মাঝারি নিশ্চয়তা' : 'কম নিশ্চয়তা'})
                        </span>
                      </div>

                      <p className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-line">
                        {rep.aiReview.analysisSummary}
                      </p>

                      {rep.aiReview.suggestedCorrectAnswer && (
                        <div className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 space-y-1 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/50">
                          <div>
                            <span className="font-semibold">AI প্রস্তাবিত সঠিক উত্তর: </span>(
                            {rep.aiReview.suggestedCorrectAnswer}){' '}
                            {rep.aiReview.suggestedOptions?.find(
                              (o) => o.key === rep.aiReview?.suggestedCorrectAnswer
                            )?.text ?? ''}
                          </div>
                          {rep.aiReview.suggestedExplanation && (
                            <div className="whitespace-pre-line">
                              <span className="font-semibold">AI প্রস্তাবিত ব্যাখ্যা: </span>
                              {rep.aiReview.suggestedExplanation}
                            </div>
                          )}
                        </div>
                      )}

                      {targetQ && rep.status !== 'resolved' && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-2">
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() =>
                              void handleApproveAiSuggestionDirectly(rep, targetQ, rep.aiReview!)
                            }
                            className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>AI পরামর্শ সরাসরি অনুমোদন করুন</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenCustomEditWithAi(rep, targetQ, rep.aiReview)}
                            className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-emerald-700 text-emerald-900 dark:border-emerald-500 dark:text-emerald-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>কাস্টম সম্পাদনা ও অনুমোদন</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Report Actions Row */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {targetQ && rep.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={isAiBusy}
                        onClick={() => void handleRequestAiReview(rep, targetQ)}
                        className="min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isAiBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                        <span>
                          {isAiBusy ? 'Gemini AI যাচাই করছে...' : 'Gemini AI দিয়ে রিভিউ করুন'}
                        </span>
                      </button>
                    )}

                    {targetQ && (
                      <button
                        type="button"
                        onClick={() => handleOpenCustomEditWithAi(rep, targetQ, rep.aiReview)}
                        className="min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>প্রশ্ন সম্পাদনা করুন</span>
                      </button>
                    )}

                    {(rep.status === 'pending' || rep.status === 'ai_reviewed') && (
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateReportStatus(
                            rep.id,
                            'dismissed',
                            'অ্যাডমিন যাচাইয়ে প্রশ্নটি সঠিক পাওয়া গেছে',
                            rep.aiReview
                          )
                        }
                        className="min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>সঠিক আছে (রিপোর্ট বাতিল)</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Add Single Question & Auto-Classify Batch */}
      {subTab === 'add' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Single Question Form */}
          <form
            onSubmit={handleAddSingleQuestion}
            className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-emerald-700" />
                <span>একক প্রশ্ন সংযোজন (স্বয়ংক্রিয় শ্রেণিবিন্যাসসহ)</span>
              </h2>
              <button
                type="button"
                onClick={handleAutoClassifySingle}
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-300 dark:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>অটো-ক্লাসিফাই করুন</span>
              </button>
            </div>

            {classifyHint && (
              <div className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg">
                {classifyHint}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                প্রশ্ন লিখুন
              </label>
              <textarea
                rows={2}
                required
                value={newQText}
                onChange={(e) => setNewQText(e.target.value)}
                placeholder="প্রশ্নের মূল টেক্সট লিখুন..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="অপশন (ক)"
                className="min-h-[42px] px-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="অপশন (খ)"
                className="min-h-[42px] px-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
              <input
                type="text"
                required
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="অপশন (গ)"
                className="min-h-[42px] px-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
              <input
                type="text"
                required
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="অপশন (ঘ)"
                className="min-h-[42px] px-3 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newSubject}
                onChange={(e) => {
                  const sId = e.target.value;
                  const firstCh = syllabus.find((s) => s.id === sId)?.chapters[0];
                  setNewSubject(sId);
                  setNewChapter(firstCh?.id ?? '');
                  setNewTopic(firstCh?.topics[0]?.id ?? '');
                }}
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                {syllabus.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={newChapter}
                onChange={(e) => {
                  const cId = e.target.value;
                  const firstTp = chaptersForNew.find((c) => c.id === cId)?.topics[0];
                  setNewChapter(cId);
                  setNewTopic(firstTp?.id ?? '');
                }}
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                {chaptersForNew.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                {topicsForNew.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <select
                value={correctKey}
                onChange={(e) => setCorrectKey(e.target.value as OptionKey)}
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                <option value="ক">সঠিক: ক</option>
                <option value="খ">সঠিক: খ</option>
                <option value="গ">সঠিক: গ</option>
                <option value="ঘ">সঠিক: ঘ</option>
              </select>

              <select
                value={newExamTag}
                onChange={(e) => setNewExamTag(e.target.value as ExamTag)}
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              >
                {Object.entries(EXAM_TAG_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                placeholder="সাল (২০২৫)"
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />

              <input
                type="text"
                value={newMinistry}
                onChange={(e) => setNewMinistry(e.target.value)}
                placeholder="পরীক্ষা/মন্ত্রণালয়"
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                placeholder="সূত্র বই"
                className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
              />
            </div>

            <textarea
              rows={2}
              value={newExplanation}
              onChange={(e) => setNewExplanation(e.target.value)}
              placeholder="ব্যাখ্যা, নিয়ম বা শর্টকাট সমাধান..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            />

            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
            >
              প্রশ্নব্যাংকে যুক্ত করুন
            </button>
          </form>

          {/* Batch Import (ToC-less PDF/Scan support) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>ব্যাচ প্রশ্ন আমদানি (ToC-বিহীন JSON)</span>
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              নতুন পিডিএফ বা স্ক্যান থেকে প্রাপ্ত প্রশ্নে অধ্যায়/টপিক না থাকলেও সমস্যা নেই—এই অংশে JSON অ্যারে পেস্ট করলে সিস্টেম স্বয়ংক্রিয়ভাবে মূল সূচিপত্রের নিকটতম অধ্যায় ও টপিকে যুক্ত করবে এবং ডুপ্লিকেট প্রশ্ন বাদ দেবে।
            </p>
            <textarea
              rows={9}
              value={batchJson}
              onChange={(e) => setBatchJson(e.target.value)}
              placeholder={`[\n  {\n    "question_text": "বাংলাদেশের জাতীয় কবি কে?",\n    "options": [{"key":"ক","text":"রবীন্দ্রনাথ"},{"key":"খ","text":"কাজী নজরুল ইসলাম"},{"key":"গ","text":"জসীমউদ্দীন"},{"key":"ঘ","text":"জীবনানন্দ"}],\n    "correct_answer": "খ",\n    "explanation": "কাজী নজরুল ইসলাম বাংলাদেশের জাতীয় কবি।"\n  }\n]`}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            />
            <button
              type="button"
              disabled={!batchJson.trim()}
              onClick={() => void handleBatchImport()}
              className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 disabled:opacity-40 cursor-pointer"
            >
              অটো-ক্লাসিফাই করে ব্যাচ যুক্ত করুন
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: Add Custom Topic */}
      {subTab === 'topics' && (
        <div className="max-w-2xl bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <FolderPlus className="w-4 h-4 text-emerald-700" />
            <span>বিদ্যমান অধ্যায়ে নতুন উপ-টপিক সংযোজন</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            পূর্বের সূচিপত্র ও অধ্যায় অক্ষুণ্ণ রেখে যেকোনো অধ্যায়ে নতুন উপ-টপিক যোগ করতে পারবেন।
          </p>

          <div className="space-y-3">
            <select
              value={topicSubjId}
              onChange={(e) => {
                const sId = e.target.value;
                setTopicSubjId(sId);
                setTopicChapId(syllabus.find((s) => s.id === sId)?.chapters[0]?.id ?? '');
              }}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            >
              {syllabus.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={topicChapId}
              onChange={(e) => setTopicChapId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            >
              {chaptersForCustomTopic.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.chapterNumber ? `${c.chapterNumber}: ` : ''}
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={customTopicName}
              onChange={(e) => setCustomTopicName(e.target.value)}
              placeholder="নতুন উপ-টপিকের নাম লিখুন..."
              maxLength={120}
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
            />

            <button
              type="button"
              disabled={!customTopicName.trim()}
              onClick={async () => {
                await onAddCustomTopic(topicSubjId, topicChapId, customTopicName);
                setCustomTopicName('');
                setStatusMessage('নতুন উপ-টপিক সফলভাবে সূচিপত্রে সংযোজিত হয়েছে।');
              }}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-800 text-white disabled:opacity-40 cursor-pointer"
            >
              উপ-টপিক যুক্ত করুন
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: Maintenance Tools & Direct Question Browser */}
      {subTab === 'maintenance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
              <div className="text-xs text-neutral-500">সক্রিয় মোট প্রশ্ন</div>
              <div className="font-mono-num text-2xl font-bold text-neutral-900 dark:text-white mt-1">
                {toBengaliNumber(questions.length)}টি
              </div>
            </div>
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
              <div className="text-xs text-neutral-500">মোট বিষয়</div>
              <div className="font-mono-num text-2xl font-bold text-neutral-900 dark:text-white mt-1">
                {toBengaliNumber(syllabus.length)}টি
              </div>
            </div>
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
              <div className="text-xs text-neutral-500">অপেক্ষমাণ রিপোর্ট</div>
              <div className="font-mono-num text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                {toBengaliNumber(pendingOrAiCount)}টি
              </div>
            </div>
            <div className="bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
              <div className="text-xs text-neutral-500">সমাধানকৃত রিপোর্ট</div>
              <div className="font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                {toBengaliNumber(reports.filter((r) => r.status === 'resolved').length)}টি
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Global Maintenance Notice Control */}
            <form
              onSubmit={handleSaveMaintenanceSettings}
              className="lg:col-span-5 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                <Settings className="w-4 h-4 text-emerald-700" />
                <span>প্ল্যাটফর্ম ঘোষণা ও রক্ষণাবেক্ষণ</span>
              </h2>

              <label className="flex items-center gap-2.5 text-sm text-neutral-800 dark:text-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintMode}
                  onChange={(e) => setMaintMode(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>শীর্ষে রক্ষণাবেক্ষণ / আপডেট বার্তা প্রদর্শন করুন</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                  ঘোষণা বার্তা
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={maintNotice}
                  onChange={(e) => setMaintNotice(e.target.value)}
                  placeholder="যেমন: প্রশ্নব্যাংকের তথ্য হালনাগাদ চলছে। সাময়িক অসুবিধার জন্য দুঃখিত।"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                />
              </div>

              <button
                type="submit"
                disabled={savingAction}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white disabled:opacity-50 cursor-pointer"
              >
                সেটিংস সংরক্ষণ করুন
              </button>
            </form>

            {/* Live Question Finder & Direct Patch */}
            <div className="lg:col-span-7 bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white pb-2 border-b border-neutral-100 dark:border-neutral-800">
                যেকোনো প্রশ্ন খুঁজুন ও সরাসরি সম্পাদনা করুন
              </h2>
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={maintSearchQuery}
                  onChange={(e) => setMaintSearchQuery(e.target.value)}
                  placeholder="প্রশ্নের আইডি বা মূল লেখা দিয়ে খুঁজুন..."
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0F1714]"
                />
              </div>

              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[420px] overflow-y-auto">
                {maintSearchResults.map((q) => (
                  <div
                    key={q.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-mono text-neutral-500">
                        {q.id} · {lookupMaps.subjectNames[q.subject] ?? q.subject}
                      </div>
                      <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                        {q.question_text}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuestion(q);
                        setActiveReportId(null);
                      }}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 text-emerald-800 dark:text-emerald-300 shrink-0 cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Backup & Reset */}
      {subTab === 'backup' && (
        <div className="max-w-2xl bg-white dark:bg-[#141D1A] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
            ব্যাকআপ ও লোকাল স্টোরেজ ব্যবস্থাপনা
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            আপনার যোগ করা নতুন প্রশ্ন, সংশোধন এবং ভুল রিপোর্ট ক্লাউডের পাশাপাশি ব্রাউজারের লোকাল স্টোরেজেও নিরাপদভাবে ব্যাকআপ থাকে। যেকোনো সময় সম্পূর্ণ ডাটাবেজ JSON ফাইল হিসেবে ডাউনলোড করে মোবাইলে সংরক্ষণ করতে পারেন।
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>সম্পূর্ণ ডাটাবেজ ডাউনলোড (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetLocalData();
                setStatusMessage('লোকাল সংশোধন ও অতিরিক্ত ডাটা রিসেট করা হয়েছে।');
              }}
              className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>লোকাল ক্যাশ রিসেট</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
