import {
  AutoSaveSummary,
  MapMarker,
  ModularShipData,
  StorageContainerData,
  TechTombData,
} from './types';

export const SAVES_INDEX_STORAGE_KEY = 'astrovox_saves_index_v1';
const FALLBACK_SLOT_PREFIX = 'astrovox_save_slot_v1_';
const IDB_NAME = 'astrovox_saves_db';
const IDB_VERSION = 1;
const IDB_STORE = 'saves';

export interface SaveSlotRecord<TPayload = Record<string, unknown>> {
  id: string;
  name: string;
  createdAt: number;
  savedAt: number;
  autosave: TPayload;
  planetEdits: Record<string, Array<[string, number]>>;
  modularShip: {
    ship: ModularShipData;
    pos: [number, number, number];
    yaw: number;
  } | null;
  storages: StorageContainerData[];
  techTombs: TechTombData[];
  markers: MapMarker[];
  lootedPoiIds: string[];
  clearedDungeonIds: string[];
  exploredOrbitalSiteIds: string[];
}

// In-memory write-through cache prevents any async race when saving and immediately loading
const memorySlotCache = new Map<string, SaveSlotRecord<any>>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

export function generateSaveId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `save_${ts}_${rand}`;
}

function openSavesDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function writeIndex(summaries: AutoSaveSummary[]): AutoSaveSummary[] {
  const sorted = [...summaries].sort((a, b) => b.savedAt - a.savedAt);
  try {
    localStorage.setItem(SAVES_INDEX_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota errors on index
  }
  return sorted;
}

export function listSaveSummaries(): AutoSaveSummary[] {
  try {
    const raw = localStorage.getItem(SAVES_INDEX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AutoSaveSummary =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.savedAt === 'number' &&
          typeof item.planetId === 'string',
      )
      .sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export function upsertSaveSummary(summary: AutoSaveSummary): AutoSaveSummary[] {
  const list = listSaveSummaries().filter((s) => s.id !== summary.id);
  list.unshift(summary);
  return writeIndex(list);
}

export function removeSaveSummary(id: string): AutoSaveSummary[] {
  const list = listSaveSummaries().filter((s) => s.id !== id);
  return writeIndex(list);
}

export async function saveSlotRecord<TPayload>(
  record: SaveSlotRecord<TPayload>,
  summary: AutoSaveSummary,
): Promise<boolean> {
  memorySlotCache.set(record.id, record);
  upsertSaveSummary(summary);

  const db = await openSavesDb();
  if (db) {
    const ok = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    if (ok) {
      // Remove any fallback copy once safely stored in IndexedDB
      try {
        localStorage.removeItem(FALLBACK_SLOT_PREFIX + record.id);
      } catch {
        // Ignore
      }
      return true;
    }
  }

  // Graceful fallback to localStorage if IndexedDB is unavailable
  try {
    localStorage.setItem(FALLBACK_SLOT_PREFIX + record.id, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export async function loadSlotRecord<TPayload = Record<string, unknown>>(
  id: string,
): Promise<SaveSlotRecord<TPayload> | null> {
  const cached = memorySlotCache.get(id);
  if (cached) {
    return cached as SaveSlotRecord<TPayload>;
  }

  const db = await openSavesDb();
  if (db) {
    const fromDb = await new Promise<SaveSlotRecord<TPayload> | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => resolve((req.result as SaveSlotRecord<TPayload>) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromDb) {
      memorySlotCache.set(id, fromDb);
      return fromDb;
    }
  }

  try {
    const raw = localStorage.getItem(FALLBACK_SLOT_PREFIX + id);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveSlotRecord<TPayload>;
    if (parsed && parsed.id === id) {
      memorySlotCache.set(id, parsed);
      return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function deleteSaveSlot(id: string): Promise<AutoSaveSummary[]> {
  memorySlotCache.delete(id);
  const updated = removeSaveSummary(id);

  try {
    localStorage.removeItem(FALLBACK_SLOT_PREFIX + id);
  } catch {
    // Ignore
  }

  const db = await openSavesDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  return updated;
}

export async function renameSaveSlot(id: string, nextName: string): Promise<AutoSaveSummary[]> {
  const cleanName = nextName.trim().slice(0, 36);
  if (!cleanName) return listSaveSummaries();

  const list = listSaveSummaries();
  const updatedList = list.map((s) => (s.id === id ? { ...s, name: cleanName } : s));
  writeIndex(updatedList);

  const record = await loadSlotRecord(id);
  if (record) {
    const updatedRecord: SaveSlotRecord<any> = { ...record, name: cleanName };
    const summary = updatedList.find((s) => s.id === id);
    if (summary) {
      await saveSlotRecord(updatedRecord, summary);
    }
  }
  return updatedList;
}

export async function duplicateSaveSlot(id: string): Promise<AutoSaveSummary[] | null> {
  const existingSummaries = listSaveSummaries();
  const sourceSummary = existingSummaries.find((s) => s.id === id);
  if (!sourceSummary) return null;
  if (sourceSummary.modularDifficulty?.permadeath) {
    return null;
  }

  const sourceRecord = await loadSlotRecord<Record<string, unknown>>(id);
  if (!sourceRecord) return null;

  const now = Date.now();
  const newId = generateSaveId();
  const baseName = sourceRecord.name.replace(/\s*\(Cópia(?:\s+\d+)?\)$/i, '').trim() || 'Expedição';
  const copyName = `${baseName} (Cópia)`.slice(0, 36);

  const clonedRecord: SaveSlotRecord<Record<string, unknown>> = JSON.parse(
    JSON.stringify({
      ...sourceRecord,
      id: newId,
      name: copyName,
      createdAt: now,
      savedAt: now,
      autosave: {
        ...(sourceRecord.autosave as Record<string, unknown>),
        savedAt: now,
      },
    }),
  );

  const clonedSummary: AutoSaveSummary = {
    ...sourceSummary,
    id: newId,
    name: copyName,
    createdAt: now,
    savedAt: now,
  };

  await saveSlotRecord(clonedRecord, clonedSummary);
  return listSaveSummaries();
}
