export type EnglishItem = { zh: string; en: string; phonetic?: string };

export type VocabularyAsset = EnglishItem & {
  id: string;
  createdAt: number;
  source: "ask" | "photo";
  reviewStage?: number;
  nextReviewAt?: number;
  correctCount?: number;
  wrongCount?: number;
  lastReviewedAt?: number;
};

export type StudyStats = {
  totalSeconds: number;
  streak: number;
  lastStudyDate: string;
  daily: Record<string, { seconds: number; listened: number; correct: number }>;
};

export type ListeningLine = {
  id: string;
  en: string;
  zh?: string;
  role?: string;
  voiceId?: string;
};

export type ListeningContent = {
  id: string;
  type: "dialogue" | "story";
  title: string;
  description?: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  source: "built-in" | "uploaded";
  createdAt: number;
  lines: ListeningLine[];
};

export type HistoryRecord = {
  id: string;
  type: "ask" | "photo";
  createdAt: number;
  items: EnglishItem[];
  input?: string;
  image?: Blob;
};
