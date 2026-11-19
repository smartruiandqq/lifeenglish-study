export type EnglishItem = { zh: string; en: string; phonetic?: string };

export type VocabularyAsset = EnglishItem & {
  id: string;
  createdAt: number;
  source: "ask" | "photo";
};

export type HistoryRecord = {
  id: string;
  type: "ask" | "photo";
  createdAt: number;
  items: EnglishItem[];
  input?: string;
  image?: Blob;
};
