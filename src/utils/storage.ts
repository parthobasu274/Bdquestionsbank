import {
  ErrorReport,
  MockTestAttempt,
  QuestionRecord,
  TopicNode,
} from '../types/questionBank';
import { sanitizeText } from './sanitize';

const STORAGE_KEYS = {
  BOOKMARKS: 'prostuti_kosh_bookmarks_v1',
  REPORTS: 'prostuti_kosh_reports_v1',
  PATCHES: 'prostuti_kosh_patches_v1',
  CUSTOM_QUESTIONS: 'prostuti_kosh_custom_questions_v1',
  CUSTOM_TOPICS: 'prostuti_kosh_custom_topics_v1',
  MOCK_HISTORY: 'prostuti_kosh_mock_history_v1',
  THEME: 'prostuti_kosh_theme_v1',
} as const;

export interface CustomTopicEntry {
  subjectId: string;
  chapterId: string;
  topic: TopicNode;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadBookmarks(): string[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.BOOKMARKS, []);
  return Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
}

export function saveBookmarks(ids: string[]): void {
  safeWriteJson(STORAGE_KEYS.BOOKMARKS, ids.slice(0, 2000));
}

export function loadErrorReports(): ErrorReport[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.REPORTS, []);
  return Array.isArray(data) ? (data as ErrorReport[]) : [];
}

export function saveErrorReports(reports: ErrorReport[]): void {
  safeWriteJson(STORAGE_KEYS.REPORTS, reports.slice(0, 500));
}

export function loadQuestionPatches(): Record<string, Partial<QuestionRecord>> {
  const data = safeReadJson<unknown>(STORAGE_KEYS.PATCHES, {});
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, Partial<QuestionRecord>>)
    : {};
}

export function saveQuestionPatches(patches: Record<string, Partial<QuestionRecord>>): void {
  safeWriteJson(STORAGE_KEYS.PATCHES, patches);
}

export function loadCustomQuestions(): QuestionRecord[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.CUSTOM_QUESTIONS, []);
  return Array.isArray(data) ? (data as QuestionRecord[]) : [];
}

export function saveCustomQuestions(questions: QuestionRecord[]): void {
  safeWriteJson(STORAGE_KEYS.CUSTOM_QUESTIONS, questions.slice(0, 3000));
}

export function loadCustomTopics(): CustomTopicEntry[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.CUSTOM_TOPICS, []);
  return Array.isArray(data) ? (data as CustomTopicEntry[]) : [];
}

export function saveCustomTopics(topics: CustomTopicEntry[]): void {
  safeWriteJson(STORAGE_KEYS.CUSTOM_TOPICS, topics.slice(0, 300));
}

export function loadMockHistory(): MockTestAttempt[] {
  const data = safeReadJson<unknown>(STORAGE_KEYS.MOCK_HISTORY, []);
  return Array.isArray(data) ? (data as MockTestAttempt[]) : [];
}

export function saveMockHistory(history: MockTestAttempt[]): void {
  safeWriteJson(STORAGE_KEYS.MOCK_HISTORY, history.slice(0, 100));
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // ignore storage errors
  }
}

export function sanitizeNewQuestion(q: Partial<QuestionRecord>, indexHint = 1): QuestionRecord | null {
  const text = sanitizeText(q.question_text, 1500);
  if (!text) return null;

  const validKeys = ['ক', 'খ', 'গ', 'ঘ'] as const;
  const rawOptions = Array.isArray(q.options) ? q.options : [];
  const options = validKeys.map((k, idx) => {
    const found = rawOptions.find((o) => o && o.key === k) ?? rawOptions[idx];
    return {
      key: k,
      text: sanitizeText(found?.text ?? '', 400) || `অপশন ${k}`,
    };
  });

  const correct = validKeys.includes(q.correct_answer as typeof validKeys[number])
    ? (q.correct_answer as typeof validKeys[number])
    : 'ক';

  const id = sanitizeText(q.id, 60) || `custom_${Date.now()}_${indexHint}`;

  return {
    id,
    subject: sanitizeText(q.subject, 60) || 'bangla',
    chapter: sanitizeText(q.chapter, 60) || 'bn_ch_01',
    topic: sanitizeText(q.topic, 60) || 'bn_t_01_01',
    exam_tags: Array.isArray(q.exam_tags) && q.exam_tags.length > 0 ? q.exam_tags : ['BCS'],
    exam_year: sanitizeText(q.exam_year, 30) || 'সাম্প্রতিক',
    exam_name_or_ministry: sanitizeText(q.exam_name_or_ministry, 150) || 'সংযোজিত প্রশ্ন',
    question_text: text,
    options,
    correct_answer: correct,
    explanation: sanitizeText(q.explanation, 3000),
    source_book: sanitizeText(q.source_book, 120) || 'ব্যবহারকারী সংযোজিত',
    report_status: 'none',
    admin_review_note: sanitizeText(q.admin_review_note, 500),
  };
}
