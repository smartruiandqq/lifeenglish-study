import type { EnglishItem, HistoryRecord, VocabularyAsset } from "./types";

const DB_NAME = "life-english";
const HISTORY_STORE = "history";
const ASSET_STORE = "assets";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(HISTORY_STORE)) {
        request.result.createObjectStore(HISTORY_STORE, { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains(ASSET_STORE)) {
        request.result.createObjectStore(ASSET_STORE, { keyPath: "id" });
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
};
