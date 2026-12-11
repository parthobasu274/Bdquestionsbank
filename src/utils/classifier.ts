import {
  ClassificationResult,
  QuestionRecord,
  SubjectNode,
  TopicNode,
} from '../types/questionBank';
import { normalizeForDuplicateCheck, sanitizeText } from './sanitize';

const MAX_BATCH_IMPORT = 200;

export function mergeSyllabusWithCustomTopics(
  baseSyllabus: SubjectNode[],
  customTopics: Array<{ subjectId: string; chapterId: string; topic: TopicNode }>
): SubjectNode[] {
  if (!customTopics.length) return baseSyllabus;

  return baseSyllabus.map((subj) => {
    const subjTopics = customTopics.filter((t) => t.subjectId === subj.id);
    if (!subjTopics.length) return subj;

    return {
      ...subj,
      chapters: subj.chapters.map((chap) => {
        const additions = subjTopics
          .filter((t) => t.chapterId === chap.id)
          .map((t) => t.topic);
        if (!additions.length) return chap;

        const existingIds = new Set(chap.topics.map((t) => t.id));
        const uniqueAdditions = additions.filter((t) => !existingIds.has(t.id));
        return {
          ...chap,
          topics: [...chap.topics, ...uniqueAdditions],
        };
      }),
    };
  });
}

export function autoClassifyQuestion(
  text: string,
  optionsText: string,
  explanation: string,
  syllabus: SubjectNode[]
): ClassificationResult {
  const combined = `${sanitizeText(text)} ${sanitizeText(optionsText)} ${sanitizeText(explanation)}`.toLowerCase();

  let bestScore = 0;
  let bestMatch: ClassificationResult = {
    subject: syllabus[0]?.id ?? 'bangla',
    chapter: syllabus[0]?.chapters[0]?.id ?? 'bn_ch_01',
    topic: syllabus[0]?.chapters[0]?.topics[0]?.id ?? 'bn_t_01_01',
    confidence: 'low',
    matchedKeywords: [],
  };

  for (let s = 0; s < syllabus.length; s += 1) {
    const subject = syllabus[s];
    for (let c = 0; c < subject.chapters.length; c += 1) {
      const chapter = subject.chapters[c];
      for (let t = 0; t < chapter.topics.length; t += 1) {
        const topic = chapter.topics[t];
        const keywords = topic.keywords ?? [];
        let score = 0;
        const matched: string[] = [];

        for (let k = 0; k < keywords.length; k += 1) {
          const kw = keywords[k].toLowerCase().trim();
          if (kw && combined.includes(kw)) {
            score += kw.length >= 5 ? 3 : 2;
            matched.push(keywords[k]);
          }
        }

        const topicNameLower = topic.name.toLowerCase();
        if (topicNameLower.length > 3 && combined.includes(topicNameLower)) {
          score += 4;
          matched.push(topic.name);
        }

        if (score > bestScore) {
          bestScore = score;
          bestMatch = {
            subject: subject.id,
            chapter: chapter.id,
            topic: topic.id,
            confidence: score >= 5 ? 'high' : score >= 2 ? 'medium' : 'low',
            matchedKeywords: matched.slice(0, 5),
          };
        }
      }
    }
  }

  // Fallback heuristic if no keyword hit: detect pure ASCII English grammar vs Math numbers vs Bangla
  if (bestScore === 0) {
    const hasBangla = /[\u0980-\u09FF]/.test(combined);
    const hasMathSymbols = /[=%√²³÷×]|\d+\s*(টাকা|বছর|দিন|শতাংশ|অনুপাত|সমীকরণ)/.test(combined);
    if (!hasBangla && /[a-z]{3,}/.test(combined)) {
      return {
        subject: 'english',
        chapter: 'en_ch_01',
        topic: 'en_t_01_01',
        confidence: 'low',
        matchedKeywords: ['English heuristic'],
      };
    }
    if (hasMathSymbols) {
      return {
        subject: 'math',
        chapter: 'math_ch_01',
        topic: 'math_t_01_01',
        confidence: 'low',
        matchedKeywords: ['Math heuristic'],
      };
    }
  }

  return bestMatch;
}

export function isDuplicateQuestion(
  candidateText: string,
  existingQuestions: QuestionRecord[]
): boolean {
  const normalized = normalizeForDuplicateCheck(candidateText);
  if (!normalized) return false;

  for (let i = 0; i < existingQuestions.length; i += 1) {
    if (normalizeForDuplicateCheck(existingQuestions[i].question_text) === normalized) {
      return true;
    }
  }
  return false;
}

export function safeSliceBatch<T>(items: T[]): T[] {
  return items.slice(0, MAX_BATCH_IMPORT);
}
