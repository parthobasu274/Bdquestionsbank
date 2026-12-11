export type OptionKey = 'ক' | 'খ' | 'গ' | 'ঘ';

export type ExamTag =
  | 'BCS'
  | 'NTRCA'
  | 'Bank'
  | 'NSI'
  | 'Ministry'
  | 'Primary'
  | 'BJS'
  | 'University'
  | 'Other';

export type ReportStatus = 'none' | 'reported' | 'resolved' | 'dismissed';

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface QuestionRecord {
  id: string;
  subject: string;
  chapter: string;
  topic: string;
  exam_tags: ExamTag[];
  exam_year: string;
  exam_name_or_ministry: string;
  question_text: string;
  options: QuestionOption[];
  correct_answer: OptionKey;
  explanation: string;
  source_book: string;
  report_status: ReportStatus;
  admin_review_note: string;
}

export interface TopicNode {
  id: string;
  name: string;
  keywords?: string[];
  isCustom?: boolean;
}

export interface ChapterNode {
  id: string;
  name: string;
  chapterNumber?: string;
  sourceRef?: string;
  topics: TopicNode[];
}

export interface SubjectNode {
  id: string;
  name: string;
  shortName: string;
  marks?: string;
  sourceRef: string;
  chapters: ChapterNode[];
}

export interface AiReportReview {
  verdict: 'confirmed_error' | 'no_error_found' | 'needs_clarification';
  isQuestionError: boolean;
  suggestedCorrectAnswer?: OptionKey;
  suggestedQuestionText?: string;
  suggestedOptions?: QuestionOption[];
  suggestedExplanation?: string;
  analysisSummary: string;
  confidence: 'high' | 'medium' | 'low';
  reviewedAt: string;
  model?: string;
}

export interface ErrorReport {
  id: string;
  questionId: string;
  questionSnapshot?: string;
  reason: string;
  suggestedCorrection: string;
  reporterNote: string;
  reporterUid?: string;
  reporterName?: string;
  createdAt: string;
  updatedAt?: string;
  status: 'pending' | 'ai_reviewed' | 'resolved' | 'dismissed';
  adminNote?: string;
  aiReview?: AiReportReview;
}

export interface StudyFilters {
  subject: string;
  chapter: string;
  topic: string;
  examTag: string;
  examYear: string;
  examNameOrMinistry: string;
  sourceBook: string;
  searchQuery: string;
  bookmarkedOnly: boolean;
}

export interface MockTestConfig {
  title: string;
  subject: string;
  chapter: string;
  topic: string;
  examTag: string;
  examYear: string;
  questionCount: number;
  durationMinutes: number;
  negativeMarking: boolean;
}

export interface TopicBreakdownItem {
  subject: string;
  chapter: string;
  topic: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
}

export interface MockTestAttempt {
  id: string;
  title: string;
  createdAt: string;
  createdAtIso?: string;
  questionIds: string[];
  answers: Record<string, OptionKey | null>;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  negativeMarking: boolean;
  timeSpentSeconds: number;
  topicBreakdown?: TopicBreakdownItem[];
}

export interface ClassificationResult {
  subject: string;
  chapter: string;
  topic: string;
  confidence: 'high' | 'medium' | 'low';
  matchedKeywords: string[];
}

export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  bookmarks: string[];
  createdAtIso: string;
}

export interface StudyProgressRecord {
  id: string;
  uid: string;
  itemType: 'topic' | 'question';
  subjectId: string;
  chapterId: string;
  topicId: string;
  questionId?: string;
  studiedCount: number;
  correctCount: number;
  wrongCount: number;
  completed: boolean;
  lastStudiedIso: string;
}

export interface AppGlobalSettings {
  maintenanceMode: boolean;
  maintenanceNotice: string;
  updatedAtIso: string;
  updatedBy?: string;
}

