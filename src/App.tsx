import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminReviewView } from './components/AdminReviewView';
import { AuthModal } from './components/AuthModal';
import { ActiveTab, Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MockTestView } from './components/MockTestView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { StudyPracticeView } from './components/StudyPracticeView';
import { SyllabusIndexView } from './components/SyllabusIndexView';
import { useAuth } from './contexts/AuthContext';
import { INITIAL_QUESTIONS } from './data/questions';
import { MASTER_SYLLABUS } from './data/syllabus';
import {
  AiReportReview,
  AppGlobalSettings,
  ErrorReport,
  MockTestAttempt,
  MockTestConfig,
  QuestionRecord,
  StudyFilters,
  StudyProgressRecord,
} from './types/questionBank';
import { mergeSyllabusWithCustomTopics } from './utils/classifier';
import {
  fetchCloudCatalogOverrides,
  saveAppGlobalSettingsToCloud,
  saveCustomQuestionToCloud,
  saveCustomTopicToCloud,
  saveMockAttemptToCloud,
  saveQuestionPatchToCloud,
  setTopicCompletedInCloud,
  submitErrorReportToCloud,
  subscribeErrorReportsForUserOrAdmin,
  subscribeUserMockAttempts,
  subscribeUserStudyProgress,
  syncBookmarksToCloud,
  updateErrorReportInCloud,
  upsertStudyProgressInCloud,
} from './utils/firestoreSync';
import { sanitizeText } from './utils/sanitize';
import {
  CustomTopicEntry,
  loadBookmarks,
  loadCustomQuestions,
  loadCustomTopics,
  loadErrorReports,
  loadMockHistory,
  loadQuestionPatches,
  loadThemePreference,
  saveBookmarks,
  saveCustomQuestions,
  saveCustomTopics,
  saveErrorReports,
  saveMockHistory,
  saveQuestionPatches,
  saveThemePreference,
} from './utils/storage';

const DEFAULT_FILTERS: StudyFilters = {
  subject: '',
  chapter: '',
  topic: '',
  examTag: '',
  examYear: '',
  examNameOrMinistry: '',
  sourceBook: '',
  searchQuery: '',
  bookmarkedOnly: false,
};

const DEFAULT_MOCK_CONFIG: MockTestConfig = {
  title: 'বিসিএস ও চাকরি প্রস্তুতি মক টেস্ট',
  subject: '',
  chapter: '',
  topic: '',
  examTag: '',
  examYear: '',
  questionCount: 10,
  durationMinutes: 10,
  negativeMarking: true,
};

const DEFAULT_GLOBAL_SETTINGS: AppGlobalSettings = {
  maintenanceMode: false,
  maintenanceNotice: '',
  updatedAtIso: '',
};

export default function App() {
  const { user, profile, authReady, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('syllabus');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string>('');

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [reports, setReports] = useState<ErrorReport[]>(() => loadErrorReports());
  const [patches, setPatches] = useState<Record<string, Partial<QuestionRecord>>>(() =>
    loadQuestionPatches()
  );
  const [customQuestions, setCustomQuestions] = useState<QuestionRecord[]>(() =>
    loadCustomQuestions()
  );
  const [customTopics, setCustomTopics] = useState<CustomTopicEntry[]>(() =>
    loadCustomTopics()
  );
  const [mockHistory, setMockHistory] = useState<MockTestAttempt[]>(() =>
    loadMockHistory()
  );
  const [studyProgress, setStudyProgress] = useState<StudyProgressRecord[]>([]);
  const [globalSettings, setGlobalSettings] =
    useState<AppGlobalSettings>(DEFAULT_GLOBAL_SETTINGS);

  const [studyFilters, setStudyFilters] = useState<StudyFilters>(DEFAULT_FILTERS);
  const [mockConfig, setMockConfig] = useState<MockTestConfig>(DEFAULT_MOCK_CONFIG);

  const syncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Fetch public live catalog overrides (approved patches, custom questions/topics, maintenance notice)
  useEffect(() => {
    let active = true;
    void fetchCloudCatalogOverrides().then((cloud) => {
      if (!active) return;

      if (Object.keys(cloud.patches).length > 0) {
        setPatches((prev) => {
          const next = { ...prev, ...cloud.patches };
          saveQuestionPatches(next);
          return next;
        });
      }

      if (cloud.customQuestions.length > 0) {
        setCustomQuestions((prev) => {
          const map = new Map<string, QuestionRecord>();
          for (const q of prev) map.set(q.id, q);
          for (const q of cloud.customQuestions) map.set(q.id, q);
          const next = Array.from(map.values());
          saveCustomQuestions(next);
          return next;
        });
      }

      if (cloud.customTopics.length > 0) {
        setCustomTopics((prev) => {
          const map = new Map<string, CustomTopicEntry>();
          for (const t of prev) map.set(t.topic.id, t);
          for (const t of cloud.customTopics) map.set(t.topic.id, t);
          const next = Array.from(map.values());
          saveCustomTopics(next);
          return next;
        });
      }

      if (cloud.settings) {
        setGlobalSettings(cloud.settings);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync user bookmarks once on sign-in
  useEffect(() => {
    if (!authReady || !user || !profile) {
      if (!user) syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    const merged = Array.from(new Set([...bookmarks, ...profile.bookmarks])).slice(0, 500);
    setBookmarks(merged);
    saveBookmarks(merged);
    if (merged.length !== profile.bookmarks.length) {
      void syncBookmarksToCloud(user.uid, merged).catch(() => {});
    }
  }, [authReady, user, profile, bookmarks]);

  // Subscribe to per-user study progress, mock history & reports (gated on authReady + uid)
  useEffect(() => {
    if (!authReady || !user) {
      setStudyProgress([]);
      return undefined;
    }

    const unsubProgress = subscribeUserStudyProgress(
      user.uid,
      (items) => {
        setStudyProgress(items);
      },
      () => {}
    );

    const unsubAttempts = subscribeUserMockAttempts(
      user.uid,
      (cloudAttempts) => {
        setMockHistory((prev) => {
          const map = new Map<string, MockTestAttempt>();
          for (const a of cloudAttempts) map.set(a.id, a);
          for (const a of prev) {
            if (!map.has(a.id)) map.set(a.id, a);
          }
          const next = Array.from(map.values());
          saveMockHistory(next);
          return next;
        });
      },
      () => {}
    );

    const unsubReports = subscribeErrorReportsForUserOrAdmin(
      user.uid,
      isAdmin,
      (cloudReports) => {
        setReports(cloudReports);
        saveErrorReports(cloudReports);
      },
      () => {}
    );

    return () => {
      unsubProgress();
      unsubAttempts();
      unsubReports();
    };
  }, [authReady, user, isAdmin]);

  const mergedSyllabus = useMemo(
    () => mergeSyllabusWithCustomTopics(MASTER_SYLLABUS, customTopics),
    [customTopics]
  );

  const mergedQuestions = useMemo(() => {
    const combined = [...INITIAL_QUESTIONS, ...customQuestions];
    return combined.map((q) => {
      const patch = patches[q.id];
      return patch ? { ...q, ...patch } : q;
    });
  }, [customQuestions, patches]);

  const pendingReportCount = useMemo(
    () =>
      reports.filter((r) => r.status === 'pending' || r.status === 'ai_reviewed').length,
    [reports]
  );

  const completedTopicIds = useMemo(
    () => new Set(studyProgress.filter((p) => p.completed && p.topicId).map((p) => p.topicId)),
    [studyProgress]
  );

  const handleToggleBookmark = (questionId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId];
      saveBookmarks(next);
      if (user) {
        void syncBookmarksToCloud(user.uid, next).catch(() => {});
      }
      return next;
    });
  };

  const handleRecordStudy = useCallback(
    (question: QuestionRecord, isCorrect: boolean | null) => {
      const nowIso = new Date().toISOString();
      const docId = `topic_${question.topic}`;
      const correctDelta = isCorrect === true ? 1 : 0;
      const wrongDelta = isCorrect === false ? 1 : 0;

      setStudyProgress((prev) => {
        const idx = prev.findIndex((p) => p.id === docId);
        if (idx >= 0) {
          const existing = prev[idx];
          const updated: StudyProgressRecord = {
            ...existing,
            studiedCount: existing.studiedCount + 1,
            correctCount: existing.correctCount + correctDelta,
            wrongCount: existing.wrongCount + wrongDelta,
            lastStudiedIso: nowIso,
          };
          const clone = prev.slice();
          clone[idx] = updated;
          return clone;
        }
        return [
          ...prev,
          {
            id: docId,
            uid: user?.uid || 'guest',
            itemType: 'topic',
            subjectId: question.subject,
            chapterId: question.chapter,
            topicId: question.topic,
            studiedCount: 1,
            correctCount: correctDelta,
            wrongCount: wrongDelta,
            completed: false,
            lastStudiedIso: nowIso,
          },
        ];
      });

      if (user) {
        void upsertStudyProgressInCloud(user.uid, {
          id: docId,
          itemType: 'topic',
          subjectId: question.subject,
          chapterId: question.chapter,
          topicId: question.topic,
          studiedCount: 1,
          correctCount: correctDelta,
          wrongCount: wrongDelta,
          completed: false,
          lastStudiedIso: nowIso,
        }).catch(() => {});
      }
    },
    [user]
  );

  const handleToggleTopicComplete = useCallback(
    (subjectId: string, chapterId: string, topicId: string, nextDone: boolean) => {
      const docId = `topic_${topicId}`;
      const nowIso = new Date().toISOString();
      setStudyProgress((prev) => {
        const idx = prev.findIndex((p) => p.id === docId);
        if (idx >= 0) {
          const clone = prev.slice();
          clone[idx] = { ...clone[idx], completed: nextDone, lastStudiedIso: nowIso };
          return clone;
        }
        return [
          ...prev,
          {
            id: docId,
            uid: user?.uid || 'guest',
            itemType: 'topic',
            subjectId,
            chapterId,
            topicId,
            studiedCount: nextDone ? 1 : 0,
            correctCount: 0,
            wrongCount: 0,
            completed: nextDone,
            lastStudiedIso: nowIso,
          },
        ];
      });

      if (user) {
        void setTopicCompletedInCloud(user.uid, subjectId, chapterId, topicId, nextDone).catch(
          () => {}
        );
      }
    },
    [user]
  );

  const handleSubmitReport = (
    questionId: string,
    reason: string,
    suggestedCorrection: string,
    reporterNote: string
  ) => {
    const targetQ = mergedQuestions.find((q) => q.id === questionId);
    const newReport: ErrorReport = {
      id: `rep_${Date.now()}`,
      questionId,
      questionSnapshot: targetQ ? sanitizeText(targetQ.question_text, 400) : undefined,
      reason: sanitizeText(reason, 150),
      suggestedCorrection: sanitizeText(suggestedCorrection, 400),
      reporterNote: sanitizeText(reporterNote, 600),
      reporterUid: user?.uid,
      reporterName: user?.displayName || profile?.displayName || undefined,
      createdAt: new Date().toLocaleDateString('bn-BD'),
      status: 'pending',
    };

    setReports((prev) => {
      const next = [newReport, ...prev];
      saveErrorReports(next);
      return next;
    });

    if (user) {
      void submitErrorReportToCloud(newReport, user.uid)
        .then(() => {
          setCloudNotice('আপনার ভুল রিপোর্টটি অ্যাডমিন রিভিউ সেন্টারে পাঠানো হয়েছে।');
        })
        .catch(() => {
          setCloudNotice(
            'রিপোর্টটি ডিভাইসে সংরক্ষিত হয়েছে (ক্লাউড সিঙ্ক ব্যর্থ — Firestore সেটআপ যাচাই করুন)।'
          );
        });
    } else {
      setCloudNotice(
        'রিপোর্টটি ডিভাইসে সংরক্ষিত হয়েছে। অ্যাডমিনের কাছে সরাসরি পাঠাতে সাইন ইন করুন।'
      );
    }
  };

  const handlePatchQuestion = async (
    questionId: string,
    patch: Partial<QuestionRecord>
  ) => {
    setPatches((prev) => {
      const next = {
        ...prev,
        [questionId]: { ...prev[questionId], ...patch },
      };
      saveQuestionPatches(next);
      return next;
    });
    if (user && isAdmin) {
      await saveQuestionPatchToCloud(questionId, patch, user.uid).catch(() => {});
    }
  };

  const handleUpdateReportStatus = async (
    reportId: string,
    status: ErrorReport['status'],
    adminNote?: string,
    aiReview?: AiReportReview
  ) => {
    setReports((prev) => {
      const next = prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status,
              ...(adminNote !== undefined ? { adminNote } : {}),
              ...(aiReview !== undefined ? { aiReview } : {}),
              updatedAt: new Date().toISOString(),
            }
          : r
      );
      saveErrorReports(next);
      return next;
    });
    if (user && isAdmin) {
      await updateErrorReportInCloud(reportId, { status, adminNote, aiReview }).catch(() => {});
    }
  };

  const handleAppendQuestions = async (newQuestions: QuestionRecord[]) => {
    setCustomQuestions((prev) => {
      const next = [...prev, ...newQuestions];
      saveCustomQuestions(next);
      return next;
    });
    if (user && isAdmin) {
      for (const q of newQuestions) {
        await saveCustomQuestionToCloud(q).catch(() => {});
      }
    }
  };

  const handleAddCustomTopic = async (
    subjectId: string,
    chapterId: string,
    topicName: string
  ) => {
    const clean = sanitizeText(topicName, 120);
    if (!clean) return;
    const entry: CustomTopicEntry = {
      subjectId,
      chapterId,
      topic: {
        id: `custom_topic_${Date.now()}`,
        name: clean,
        keywords: [clean],
        isCustom: true,
      },
    };
    setCustomTopics((prev) => {
      const next = [...prev, entry];
      saveCustomTopics(next);
      return next;
    });
    if (user && isAdmin) {
      await saveCustomTopicToCloud(entry).catch(() => {});
    }
  };

  const handleSaveGlobalSettings = async (next: AppGlobalSettings) => {
    setGlobalSettings(next);
    if (user && isAdmin) {
      await saveAppGlobalSettingsToCloud(next).catch(() => {});
    }
  };

  const handleSaveMockAttempt = (attempt: MockTestAttempt) => {
    setMockHistory((prev) => {
      const next = [attempt, ...prev];
      saveMockHistory(next);
      return next;
    });
    if (user) {
      void saveMockAttemptToCloud(user.uid, attempt).catch(() => {});
    }
  };

  const handleResetLocalData = () => {
    setBookmarks([]);
    setReports([]);
    setPatches({});
    setCustomQuestions([]);
    setCustomTopics([]);
    setMockHistory([]);
    saveBookmarks([]);
    saveErrorReports([]);
    saveQuestionPatches({});
    saveCustomQuestions([]);
    saveCustomTopics([]);
    saveMockHistory([]);
  };

  const openStudyFor = (subjectId: string, chapterId?: string, topicId?: string) => {
    setStudyFilters({
      ...DEFAULT_FILTERS,
      subject: subjectId,
      chapter: chapterId ?? '',
      topic: topicId ?? '',
    });
    setActiveTab('study');
  };

  const startMockFor = (subjectId: string, chapterId?: string, topicId?: string) => {
    const subjName = mergedSyllabus.find((s) => s.id === subjectId)?.shortName;
    setMockConfig({
      ...DEFAULT_MOCK_CONFIG,
      title: subjName ? `${subjName} — অধ্যায়ভিত্তিক মক টেস্ট` : 'কুইক মক টেস্ট',
      subject: subjectId,
      chapter: chapterId ?? '',
      topic: topicId ?? '',
    });
    setActiveTab('mock');
  };

  const startMockFromStudyFilters = () => {
    setMockConfig({
      ...DEFAULT_MOCK_CONFIG,
      title: 'ফিল্টারকৃত প্রশ্নের মক টেস্ট',
      subject: studyFilters.subject,
      chapter: studyFilters.chapter,
      topic: studyFilters.topic,
      examTag: studyFilters.examTag,
      examYear: studyFilters.examYear,
    });
    setActiveTab('mock');
  };

  const myReports = useMemo(() => {
    if (!user) return reports;
    return reports.filter((r) => !r.reporterUid || r.reporterUid === user.uid);
  }, [reports, user]);

  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
      <Header
        activeTab={activeTab}
        onNavigate={setActiveTab}
        onStartQuickMock={() => startMockFor('')}
        pendingReportCount={pendingReportCount}
        userDisplayName={user ? profile?.displayName || user.displayName || 'অ্যাকাউন্ট' : null}
        isAdmin={isAdmin}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {globalSettings.maintenanceMode && globalSettings.maintenanceNotice && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-center text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          {globalSettings.maintenanceNotice}
        </div>
      )}

      {cloudNotice && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
            <span>{cloudNotice}</span>
            <div className="flex items-center gap-3 shrink-0">
              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="font-semibold underline cursor-pointer"
                >
                  সাইন ইন
                </button>
              )}
              <button
                type="button"
                onClick={() => setCloudNotice('')}
                className="text-xs underline cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'syllabus' && (
          <SyllabusIndexView
            syllabus={mergedSyllabus}
            questions={mergedQuestions}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            onOpenStudy={openStudyFor}
            onStartMock={startMockFor}
            completedTopicIds={completedTopicIds}
            onToggleTopicComplete={handleToggleTopicComplete}
          />
        )}

        {activeTab === 'study' && (
          <StudyPracticeView
            syllabus={mergedSyllabus}
            questions={mergedQuestions}
            filters={studyFilters}
            onChangeFilters={setStudyFilters}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onSubmitReport={handleSubmitReport}
            onStartMockFromFilters={startMockFromStudyFilters}
            onRecordStudy={handleRecordStudy}
          />
        )}

        {activeTab === 'mock' && (
          <MockTestView
            syllabus={mergedSyllabus}
            questions={mergedQuestions}
            initialConfig={mockConfig}
            mockHistory={mockHistory}
            onSaveAttempt={handleSaveMockAttempt}
          />
        )}

        {activeTab === 'dashboard' && (
          <StudentDashboardView
            syllabus={mergedSyllabus}
            questions={mergedQuestions}
            mockHistory={mockHistory}
            studyProgress={studyProgress}
            bookmarks={bookmarks}
            myReports={myReports}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenStudy={openStudyFor}
            onStartMock={startMockFor}
          />
        )}

        {activeTab === 'admin' && (
          <AdminReviewView
            syllabus={mergedSyllabus}
            questions={mergedQuestions}
            reports={reports}
            globalSettings={globalSettings}
            onPatchQuestion={handlePatchQuestion}
            onUpdateReportStatus={handleUpdateReportStatus}
            onAppendQuestions={handleAppendQuestions}
            onAddCustomTopic={handleAddCustomTopic}
            onSaveGlobalSettings={handleSaveGlobalSettings}
            onResetLocalData={handleResetLocalData}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-5 px-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
        প্রস্তুতি কোষ · বিসিএস, এনটিআরসিএ, ব্যাংক, এনএসআই ও মন্ত্রণালয় নিয়োগ প্রস্তুতির প্রশ্নব্যাংক
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onNavigate={setActiveTab}
        pendingReportCount={pendingReportCount}
        isAdmin={isAdmin}
      />

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
