import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  AiReportReview,
  AppGlobalSettings,
  ErrorReport,
  MockTestAttempt,
  OptionKey,
  QuestionRecord,
  StudyProgressRecord,
} from '../types/questionBank';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import { sanitizeText } from './sanitize';
import { CustomTopicEntry } from './storage';

// 1. Public Catalog Sync (read-only for everyone; writes restricted to verified admins in firestore.rules)
export async function fetchCloudCatalogOverrides(): Promise<{
  patches: Record<string, Partial<QuestionRecord>>;
  customQuestions: QuestionRecord[];
  customTopics: CustomTopicEntry[];
  settings: AppGlobalSettings | null;
}> {
  const patches: Record<string, Partial<QuestionRecord>> = {};
  const customQuestions: QuestionRecord[] = [];
  const customTopics: CustomTopicEntry[] = [];
  let settings: AppGlobalSettings | null = null;

  try {
    const patchesSnap = await getDocs(query(collection(db, 'questionPatches'), limit(500)));
    patchesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const patch: Partial<QuestionRecord> = {};
      if (typeof data.subject === 'string') patch.subject = data.subject;
      if (typeof data.chapter === 'string') patch.chapter = data.chapter;
      if (typeof data.topic === 'string') patch.topic = data.topic;
      if (typeof data.question_text === 'string') patch.question_text = data.question_text;
      if (Array.isArray(data.options) && data.options.length === 4) {
        patch.options = data.options;
      }
      if (typeof data.correct_answer === 'string') {
        patch.correct_answer = data.correct_answer as OptionKey;
      }
      if (typeof data.explanation === 'string') patch.explanation = data.explanation;
      if (typeof data.admin_review_note === 'string') {
        patch.admin_review_note = data.admin_review_note;
      }
      if (typeof data.report_status === 'string') {
        patch.report_status = data.report_status as QuestionRecord['report_status'];
      }
      patches[docSnap.id] = patch;
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, 'questionPatches');
    } catch {
      // Non-fatal fallback to bundled dataset
    }
  }

  try {
    const customQSnap = await getDocs(query(collection(db, 'customQuestions'), limit(300)));
    customQSnap.forEach((docSnap) => {
      const data = docSnap.data();
      customQuestions.push({
        id: docSnap.id,
        subject: String(data.subject || ''),
        chapter: String(data.chapter || ''),
        topic: String(data.topic || ''),
        exam_tags: Array.isArray(data.exam_tags) ? data.exam_tags : ['Other'],
        exam_year: String(data.exam_year || ''),
        exam_name_or_ministry: String(data.exam_name_or_ministry || ''),
        question_text: String(data.question_text || ''),
        options: Array.isArray(data.options) ? data.options : [],
        correct_answer: (data.correct_answer || 'ক') as OptionKey,
        explanation: String(data.explanation || ''),
        source_book: String(data.source_book || 'ক্লাউড সংযোজন'),
        report_status: (data.report_status || 'none') as QuestionRecord['report_status'],
        admin_review_note: String(data.admin_review_note || ''),
      });
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, 'customQuestions');
    } catch {
      // Non-fatal fallback
    }
  }

  try {
    const topicsSnap = await getDocs(query(collection(db, 'customTopics'), limit(200)));
    topicsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const cleanName = sanitizeText(String(data.topicName || ''), 120);
      if (!cleanName) return;
      customTopics.push({
        subjectId: String(data.subjectId || ''),
        chapterId: String(data.chapterId || ''),
        topic: {
          id: docSnap.id,
          name: cleanName,
          keywords: [cleanName],
          isCustom: true,
        },
      });
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, 'customTopics');
    } catch {
      // Non-fatal fallback
    }
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'appSettings', 'global'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      settings = {
        maintenanceMode: Boolean(data.maintenanceMode),
        maintenanceNotice: sanitizeText(String(data.maintenanceNotice || ''), 500),
        updatedAtIso: String(data.updatedAtIso || ''),
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
      };
    }
  } catch {
    // Settings optional
  }

  return { patches, customQuestions, customTopics, settings };
}

// 2. Student Bookmarks, Study Progress & Mock Attempts (Per-UID isolated)
export async function syncBookmarksToCloud(uid: string, bookmarks: string[]): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      bookmarks: bookmarks.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertStudyProgressInCloud(
  uid: string,
  entry: Omit<StudyProgressRecord, 'uid'>
): Promise<void> {
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${uid}/studyProgress/${safeId}`;
  try {
    const ref = doc(db, 'users', uid, 'studyProgress', safeId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prev = existing.data();
      await updateDoc(ref, {
        studiedCount: Math.min(100000, Number(prev.studiedCount || 0) + entry.studiedCount),
        correctCount: Math.min(100000, Number(prev.correctCount || 0) + entry.correctCount),
        wrongCount: Math.min(100000, Number(prev.wrongCount || 0) + entry.wrongCount),
        completed: Boolean(prev.completed || entry.completed),
        lastStudiedIso: entry.lastStudiedIso,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        uid,
        itemType: entry.itemType,
        subjectId: sanitizeText(entry.subjectId, 80),
        chapterId: sanitizeText(entry.chapterId, 80),
        topicId: sanitizeText(entry.topicId, 80),
        ...(entry.questionId ? { questionId: sanitizeText(entry.questionId, 128) } : {}),
        studiedCount: entry.studiedCount,
        correctCount: entry.correctCount,
        wrongCount: entry.wrongCount,
        completed: entry.completed,
        lastStudiedIso: entry.lastStudiedIso,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function setTopicCompletedInCloud(
  uid: string,
  subjectId: string,
  chapterId: string,
  topicId: string,
  completed: boolean
): Promise<void> {
  const safeId = `topic_${topicId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${uid}/studyProgress/${safeId}`;
  const nowIso = new Date().toISOString();
  try {
    const ref = doc(db, 'users', uid, 'studyProgress', safeId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        completed,
        lastStudiedIso: nowIso,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        uid,
        itemType: 'topic',
        subjectId: sanitizeText(subjectId, 80),
        chapterId: sanitizeText(chapterId, 80),
        topicId: sanitizeText(topicId, 80),
        studiedCount: completed ? 1 : 0,
        correctCount: 0,
        wrongCount: 0,
        completed,
        lastStudiedIso: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeUserStudyProgress(
  uid: string,
  onData: (items: StudyProgressRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/studyProgress`;
  const q = query(
    collection(db, 'users', uid, 'studyProgress'),
    where('uid', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: StudyProgressRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        records.push({
          id: docSnap.id,
          uid: String(d.uid || uid),
          itemType: d.itemType === 'topic' ? 'topic' : 'question',
          subjectId: String(d.subjectId || ''),
          chapterId: String(d.chapterId || ''),
          topicId: String(d.topicId || ''),
          questionId: typeof d.questionId === 'string' ? d.questionId : undefined,
          studiedCount: Number(d.studiedCount || 0),
          correctCount: Number(d.correctCount || 0),
          wrongCount: Number(d.wrongCount || 0),
          completed: Boolean(d.completed),
          lastStudiedIso: String(d.lastStudiedIso || ''),
        });
      });
      onData(records);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveMockAttemptToCloud(
  uid: string,
  attempt: MockTestAttempt
): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${uid}/mockAttempts/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'mockAttempts', safeId), {
      id: safeId,
      uid,
      title: sanitizeText(attempt.title, 200) || 'মক টেস্ট',
      createdAt: sanitizeText(attempt.createdAt, 60),
      createdAtIso: attempt.createdAtIso || new Date().toISOString(),
      questionIds: attempt.questionIds.slice(0, 250),
      answers: attempt.answers,
      totalQuestions: attempt.totalQuestions,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      unansweredCount: attempt.unansweredCount,
      score: attempt.score,
      maxScore: attempt.maxScore,
      accuracyPercent: attempt.accuracyPercent,
      negativeMarking: Boolean(attempt.negativeMarking),
      timeSpentSeconds: Math.max(0, Math.min(86400, Math.round(attempt.timeSpentSeconds))),
      ...(attempt.topicBreakdown ? { topicBreakdown: attempt.topicBreakdown.slice(0, 120) } : {}),
      savedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeUserMockAttempts(
  uid: string,
  onData: (attempts: MockTestAttempt[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/mockAttempts`;
  const q = query(
    collection(db, 'users', uid, 'mockAttempts'),
    where('uid', '==', uid),
    orderBy('savedAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MockTestAttempt[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          title: String(d.title || 'মক টেস্ট'),
          createdAt: String(d.createdAt || ''),
          createdAtIso: typeof d.createdAtIso === 'string' ? d.createdAtIso : undefined,
          questionIds: Array.isArray(d.questionIds) ? d.questionIds : [],
          answers: typeof d.answers === 'object' && d.answers !== null ? d.answers : {},
          totalQuestions: Number(d.totalQuestions || 0),
          correctCount: Number(d.correctCount || 0),
          wrongCount: Number(d.wrongCount || 0),
          unansweredCount: Number(d.unansweredCount || 0),
          score: Number(d.score || 0),
          maxScore: Number(d.maxScore || 0),
          accuracyPercent: Number(d.accuracyPercent || 0),
          negativeMarking: Boolean(d.negativeMarking),
          timeSpentSeconds: Number(d.timeSpentSeconds || 0),
          topicBreakdown: Array.isArray(d.topicBreakdown) ? d.topicBreakdown : undefined,
        });
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// 3. Error Reports & Admin Notification Center
export async function submitErrorReportToCloud(report: ErrorReport, uid: string): Promise<void> {
  const safeId = report.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `errorReports/${safeId}`;
  try {
    await setDoc(doc(db, 'errorReports', safeId), {
      id: safeId,
      questionId: sanitizeText(report.questionId, 128),
      ...(report.questionSnapshot
        ? { questionSnapshot: sanitizeText(report.questionSnapshot, 500) }
        : {}),
      reason: sanitizeText(report.reason, 160),
      suggestedCorrection: sanitizeText(report.suggestedCorrection, 500),
      reporterNote: sanitizeText(report.reporterNote, 800),
      reporterUid: uid,
      ...(report.reporterName ? { reporterName: sanitizeText(report.reporterName, 120) } : {}),
      createdAt: sanitizeText(report.createdAt, 60),
      status: 'pending',
      submittedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeErrorReportsForUserOrAdmin(
  uid: string,
  isAdmin: boolean,
  onData: (reports: ErrorReport[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'errorReports';
  const q = isAdmin
    ? query(collection(db, 'errorReports'), orderBy('submittedAt', 'desc'), limit(200))
    : query(
        collection(db, 'errorReports'),
        where('reporterUid', '==', uid),
        orderBy('submittedAt', 'desc'),
        limit(50)
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ErrorReport[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          questionId: String(d.questionId || ''),
          questionSnapshot: typeof d.questionSnapshot === 'string' ? d.questionSnapshot : undefined,
          reason: String(d.reason || ''),
          suggestedCorrection: String(d.suggestedCorrection || ''),
          reporterNote: String(d.reporterNote || ''),
          reporterUid: typeof d.reporterUid === 'string' ? d.reporterUid : undefined,
          reporterName: typeof d.reporterName === 'string' ? d.reporterName : undefined,
          createdAt: String(d.createdAt || ''),
          updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
          status: (d.status || 'pending') as ErrorReport['status'],
          adminNote: typeof d.adminNote === 'string' ? d.adminNote : undefined,
          aiReview:
            typeof d.aiReview === 'object' && d.aiReview !== null
              ? (d.aiReview as AiReportReview)
              : undefined,
        });
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateErrorReportInCloud(
  reportId: string,
  update: {
    status: ErrorReport['status'];
    adminNote?: string;
    aiReview?: AiReportReview;
  }
): Promise<void> {
  const safeId = reportId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `errorReports/${safeId}`;
  try {
    await updateDoc(doc(db, 'errorReports', safeId), {
      status: update.status,
      ...(update.adminNote !== undefined
        ? { adminNote: sanitizeText(update.adminNote, 600) }
        : {}),
      ...(update.aiReview !== undefined ? { aiReview: update.aiReview } : {}),
      updatedAt: new Date().toISOString(),
      reviewedTimestamp: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// 4. Admin Live Question Bank Writes
export async function saveQuestionPatchToCloud(
  questionId: string,
  patch: Partial<QuestionRecord>,
  adminUid: string
): Promise<void> {
  const safeId = questionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `questionPatches/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      questionId: safeId,
      updatedAt: serverTimestamp(),
      updatedBy: adminUid,
    };
    if (patch.subject !== undefined) payload.subject = sanitizeText(patch.subject, 80);
    if (patch.chapter !== undefined) payload.chapter = sanitizeText(patch.chapter, 80);
    if (patch.topic !== undefined) payload.topic = sanitizeText(patch.topic, 80);
    if (patch.question_text !== undefined) {
      payload.question_text = sanitizeText(patch.question_text, 2000);
    }
    if (patch.options !== undefined) {
      payload.options = patch.options.map((o) => ({
        key: o.key,
        text: sanitizeText(o.text, 400),
      }));
    }
    if (patch.correct_answer !== undefined) payload.correct_answer = patch.correct_answer;
    if (patch.explanation !== undefined) {
      payload.explanation = sanitizeText(patch.explanation, 4000);
    }
    if (patch.admin_review_note !== undefined) {
      payload.admin_review_note = sanitizeText(patch.admin_review_note, 600);
    }
    if (patch.report_status !== undefined) payload.report_status = patch.report_status;

    await setDoc(doc(db, 'questionPatches', safeId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCustomQuestionToCloud(question: QuestionRecord): Promise<void> {
  const safeId = question.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `customQuestions/${safeId}`;
  try {
    await setDoc(doc(db, 'customQuestions', safeId), {
      id: safeId,
      subject: sanitizeText(question.subject, 80),
      chapter: sanitizeText(question.chapter, 80),
      topic: sanitizeText(question.topic, 80),
      exam_tags: Array.isArray(question.exam_tags) ? question.exam_tags.slice(0, 10) : ['Other'],
      exam_year: sanitizeText(question.exam_year, 20),
      exam_name_or_ministry: sanitizeText(question.exam_name_or_ministry, 160),
      question_text: sanitizeText(question.question_text, 2000),
      options: question.options.slice(0, 4).map((o) => ({
        key: o.key,
        text: sanitizeText(o.text, 400),
      })),
      correct_answer: question.correct_answer,
      explanation: sanitizeText(question.explanation, 4000),
      source_book: sanitizeText(question.source_book, 160),
      report_status: question.report_status,
      admin_review_note: sanitizeText(question.admin_review_note, 600),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveCustomTopicToCloud(entry: CustomTopicEntry): Promise<void> {
  const safeId = entry.topic.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `customTopics/${safeId}`;
  try {
    await setDoc(doc(db, 'customTopics', safeId), {
      id: safeId,
      subjectId: sanitizeText(entry.subjectId, 80),
      chapterId: sanitizeText(entry.chapterId, 80),
      topicName: sanitizeText(entry.topic.name, 140),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveAppGlobalSettingsToCloud(
  settings: AppGlobalSettings
): Promise<void> {
  const path = 'appSettings/global';
  try {
    await setDoc(doc(db, 'appSettings', 'global'), {
      maintenanceMode: Boolean(settings.maintenanceMode),
      maintenanceNotice: sanitizeText(settings.maintenanceNotice, 500),
      updatedAtIso: new Date().toISOString(),
      ...(settings.updatedBy ? { updatedBy: sanitizeText(settings.updatedBy, 200) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
