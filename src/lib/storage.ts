import type { TranscriptionSession } from '../types/transcription';

const DB_NAME = 'VozNautaDB';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const AUDIO_STORE = 'audioBlobs';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        const store = db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listSessions(): Promise<TranscriptionSession[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, 'readonly');
      const req = tx.objectStore(SESSIONS_STORE).getAll();
      req.onsuccess = () => {
        const items = (req.result as TranscriptionSession[]) || [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveSession(
  session: TranscriptionSession,
  audioBlob?: Blob | null
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const stores = audioBlob ? [SESSIONS_STORE, AUDIO_STORE] : [SESSIONS_STORE];
      const tx = db.transaction(stores, 'readwrite');
      tx.objectStore(SESSIONS_STORE).put(session);
      // Persist audio locally up to 45MB per recording so IndexedDB stays responsive
      if (audioBlob && audioBlob.size <= 45 * 1024 * 1024) {
        tx.objectStore(AUDIO_STORE).put({ id: session.id, blob: audioBlob });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not persist session locally:', err);
  }
}

export async function getSessionAudio(sessionId: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readonly');
      const req = tx.objectStore(AUDIO_STORE).get(sessionId);
      req.onsuccess = () => resolve(req.result?.blob ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteSession(sessionId: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([SESSIONS_STORE, AUDIO_STORE], 'readwrite');
      tx.objectStore(SESSIONS_STORE).delete(sessionId);
      tx.objectStore(AUDIO_STORE).delete(sessionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not delete session:', err);
  }
}

export async function clearAllSessions(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([SESSIONS_STORE, AUDIO_STORE], 'readwrite');
      tx.objectStore(SESSIONS_STORE).clear();
      tx.objectStore(AUDIO_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not clear sessions:', err);
  }
}

export async function exportSessionsBackup(): Promise<string> {
  const sessions = await listSessions();
  return JSON.stringify(
    {
      app: 'VozNauta by JoApps',
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions,
    },
    null,
    2
  );
}

export async function importSessionsBackup(jsonText: string): Promise<number> {
  const parsed = JSON.parse(jsonText);
  const incoming: TranscriptionSession[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.sessions)
      ? parsed.sessions
      : [];

  let count = 0;
  for (const s of incoming) {
    if (s && typeof s.id === 'string' && Array.isArray(s.segments)) {
      await saveSession({ ...s, hasAudio: false });
      count++;
    }
  }
  return count;
}

/**
 * Clear downloaded AI models from browser Cache API (Transformers.js cache).
 */
export async function clearModelCache(): Promise<number> {
  if (!('caches' in window)) return 0;
  const keys = await caches.keys();
  let deleted = 0;
  for (const k of keys) {
    if (k.includes('transformers') || k.includes('huggingface') || k.includes('onnx')) {
      await caches.delete(k);
      deleted++;
    }
  }
  return deleted;
}
