import type { EnglishItem, HistoryRecord, ListeningContent, StudyStats, VocabularyAsset } from "./types";

const DB_NAME = "life-english";
const HISTORY_STORE = "history";
const ASSET_STORE = "assets";
const META_STORE = "meta";
const LISTENING_STORE = "listening";
const AUDIO_STORE = "audio-cache";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 4);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(HISTORY_STORE)) {
        request.result.createObjectStore(HISTORY_STORE, { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains(ASSET_STORE)) {
        request.result.createObjectStore(ASSET_STORE, { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains(META_STORE)) {
        request.result.createObjectStore(META_STORE, { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains(LISTENING_STORE)) {
        request.result.createObjectStore(LISTENING_STORE, { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains(AUDIO_STORE)) {
        request.result.createObjectStore(AUDIO_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const request = action(transaction.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

export const historyDb = {
  async list() {
    const rows = await run<HistoryRecord[]>(HISTORY_STORE, "readonly", (store) => store.getAll());
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
  save(record: HistoryRecord) {
    return run(HISTORY_STORE, "readwrite", (store) => store.put(record));
  },
  remove(id: string) {
    return run(HISTORY_STORE, "readwrite", (store) => store.delete(id));
  },
};

export const assetDb = {
  async list() {
    const rows = await run<VocabularyAsset[]>(ASSET_STORE, "readonly", (store) => store.getAll());
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
  async addMany(items: EnglishItem[], source: VocabularyAsset["source"]) {
    const existing = await this.list();
    const known = new Map(existing.map((item) => [item.en.trim().toLowerCase(), item]));
    const updates: VocabularyAsset[] = [];
    const additions = items.filter((item) => {
      const key = item.en.trim().toLowerCase();
      if (!key) return false;
      const old = known.get(key);
      if (old) {
        if (!old.phonetic && item.phonetic) updates.push({ ...old, phonetic: item.phonetic });
        return false;
      }
      known.set(key, { ...item, id: "", createdAt: 0, source });
      return true;
    });
    await Promise.all([...updates, ...additions.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      source,
    }))].map((item) => run(ASSET_STORE, "readwrite", (store) => store.put(item))));
    return additions.length;
  },
  remove(id: string) {
    return run(ASSET_STORE, "readwrite", (store) => store.delete(id));
  },
  async review(id: string, result: "correct" | "hard" | "wrong") {
    const asset = await run<VocabularyAsset | undefined>(ASSET_STORE, "readonly", (store) => store.get(id));
    if (!asset) return;
    const now = Date.now();
    const oldStage = asset.reviewStage || 0;
    const reviewStage = result === "wrong" ? 0 : result === "hard" ? Math.max(0, oldStage - 1) : Math.min(4, oldStage + 1);
    const delays = [0, 1, 3, 7, 14];
    const nextReviewAt = now + delays[reviewStage] * 24 * 60 * 60 * 1000;
    await run(ASSET_STORE, "readwrite", (store) => store.put({
      ...asset,
      reviewStage,
      nextReviewAt,
      lastReviewedAt: now,
      correctCount: (asset.correctCount || 0) + (result === "correct" ? 1 : 0),
      wrongCount: (asset.wrongCount || 0) + (result === "wrong" ? 1 : 0),
    }));
  },
};

const EMPTY_STATS: StudyStats = { totalSeconds: 0, streak: 0, lastStudyDate: "", daily: {} };
function localDate(value = new Date()) {
  const year = value.getFullYear();
  return `${year}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export const studyDb = {
  async get(): Promise<StudyStats> {
    const row = await run<(StudyStats & { id: string }) | undefined>(META_STORE, "readonly", (store) => store.get("study-stats"));
    if (!row) return { ...EMPTY_STATS, daily: {} };
    const { id: _id, ...stats } = row;
    return stats;
  },
  async add(activity: { seconds?: number; listened?: number; correct?: number }) {
    const stats = await this.get();
    const today = localDate();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = localDate(yesterdayDate);
    const firstToday = stats.lastStudyDate !== today;
    const streak = firstToday ? (stats.lastStudyDate === yesterday ? stats.streak + 1 : 1) : stats.streak;
    const current = stats.daily[today] || { seconds: 0, listened: 0, correct: 0 };
    const next: StudyStats & { id: string } = {
      id: "study-stats",
      totalSeconds: stats.totalSeconds + (activity.seconds || 0),
      streak,
      lastStudyDate: today,
      daily: {
        ...stats.daily,
        [today]: {
          seconds: current.seconds + (activity.seconds || 0),
          listened: current.listened + (activity.listened || 0),
          correct: current.correct + (activity.correct || 0),
        },
      },
    };
    await run(META_STORE, "readwrite", (store) => store.put(next));
    return next;
  },
};

export const listeningDb = {
  async list() {
    const rows = await run<ListeningContent[]>(LISTENING_STORE, "readonly", (store) => store.getAll());
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
  save(content: ListeningContent) {
    return run(LISTENING_STORE, "readwrite", (store) => store.put(content));
  },
  remove(id: string) {
    return run(LISTENING_STORE, "readwrite", (store) => store.delete(id));
  },
};

export const audioDb = {
  async get(id: string) {
    const row = await run<{ id: string; blob: Blob } | undefined>(AUDIO_STORE, "readonly", (store) => store.get(id));
    return row?.blob;
  },
  put(id: string, blob: Blob) {
    return run(AUDIO_STORE, "readwrite", (store) => store.put({ id, blob }));
  },
};
