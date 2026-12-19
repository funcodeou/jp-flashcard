// ==================== 輕量 IndexedDB 本機快取（Stale-While-Revalidate 瞬開層） ====================
const JP_CACHE_DB_NAME = 'jp_flashcard_cache_v1';
const JP_CACHE_STORE = 'kv';
let _jpCacheDbPromise = null;

function openJpCacheDb() {
  if (_jpCacheDbPromise) return _jpCacheDbPromise;
  _jpCacheDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(JP_CACHE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(JP_CACHE_STORE)) {
        db.createObjectStore(JP_CACHE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return _jpCacheDbPromise;
}

async function localCacheGet(key) {
  try {
    const db = await openJpCacheDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(JP_CACHE_STORE, 'readonly');
      const req = tx.objectStore(JP_CACHE_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function localCacheSet(key, value) {
  try {
    const db = await openJpCacheDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(JP_CACHE_STORE, 'readwrite');
      tx.objectStore(JP_CACHE_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // 靜默略過快取寫入失敗
  }
}

async function localCacheClear() {
  try {
    const db = await openJpCacheDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(JP_CACHE_STORE, 'readwrite');
      tx.objectStore(JP_CACHE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // 靜默略過
  }
}
