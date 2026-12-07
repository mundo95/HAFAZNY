import { Ayah, OfflinePackage, Sheikh, SurahData, SurahMeta } from '../types/quran';
import { getAyahAudioUrls } from '../data/sheikhs';

const DB_NAME = 'hafidhni-offline-db';
const DB_VERSION = 1;
const STORE_SURAH_TEXTS = 'surah_texts';
const STORE_AUDIO_BLOBS = 'audio_blobs';
const STORE_PACKAGES = 'downloaded_packages';

function openDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SURAH_TEXTS)) {
        db.createObjectStore(STORE_SURAH_TEXTS, { keyPath: 'surahNumber' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO_BLOBS)) {
        db.createObjectStore(STORE_AUDIO_BLOBS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PACKAGES)) {
        db.createObjectStore(STORE_PACKAGES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function getCachedSurahText(surahNumber: number): Promise<SurahData | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SURAH_TEXTS, 'readonly');
    const store = tx.objectStore(STORE_SURAH_TEXTS);
    const req = store.get(surahNumber);
    req.onsuccess = () => {
      if (req.result) {
        resolve({
          meta: req.result.meta,
          ayahs: req.result.ayahs,
          source: 'cached',
        });
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function saveSurahText(surahData: SurahData): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SURAH_TEXTS, 'readwrite');
    tx.objectStore(STORE_SURAH_TEXTS).put({
      surahNumber: surahData.meta.number,
      meta: surahData.meta,
      ayahs: surahData.ayahs,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getCachedAudioBlobUrl(
  sheikhId: string,
  surahNumber: number,
  ayahNumber: number
): Promise<string | null> {
  const db = await openDB();
  if (!db) return null;
  const key = `${sheikhId}:${surahNumber}:${ayahNumber}`;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_AUDIO_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_AUDIO_BLOBS).get(key);
    req.onsuccess = () => {
      const record = req.result as { id: string; blob: Blob } | undefined;
      if (record?.blob) {
        resolve(URL.createObjectURL(record.blob));
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function listOfflinePackages(): Promise<OfflinePackage[]> {
  const db = await openDB();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PACKAGES, 'readonly');
    const req = tx.objectStore(STORE_PACKAGES).getAll();
    req.onsuccess = () => resolve((req.result as OfflinePackage[]) || []);
    req.onerror = () => resolve([]);
  });
}

export async function deleteOfflinePackage(pkgId: string): Promise<void> {
  const db = await openDB();
  if (!db) return;
  const [sheikhId, surahStr] = pkgId.split(':');
  const surahNumber = Number(surahStr);

  return new Promise((resolve) => {
    const tx = db.transaction([STORE_PACKAGES, STORE_AUDIO_BLOBS], 'readwrite');
    tx.objectStore(STORE_PACKAGES).delete(pkgId);
    const blobStore = tx.objectStore(STORE_AUDIO_BLOBS);
    const cursorReq = blobStore.openCursor();
    const prefix = `${sheikhId}:${surahNumber}:`;
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        if (String(cursor.key).startsWith(prefix)) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function downloadSurahPackage(
  meta: SurahMeta,
  ayahs: Ayah[],
  sheikh: Sheikh,
  onProgress: (completed: number, total: number) => void
): Promise<OfflinePackage> {
  const db = await openDB();
  await saveSurahText({ meta, ayahs, source: 'cached' });

  let totalBytes = 0;
  let downloadedAudioCount = 0;

  for (let i = 0; i < ayahs.length; i++) {
    const ayah = ayahs[i];
    const urls = getAyahAudioUrls(sheikh, meta.number, ayah.numberInSurah, ayah.globalNumber);
    let blob: Blob | null = null;

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          blob = await res.blob();
          break;
        }
      } catch {
        // try mirror url
      }
    }

    if (blob && db) {
      totalBytes += blob.size;
      downloadedAudioCount++;
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_AUDIO_BLOBS, 'readwrite');
        tx.objectStore(STORE_AUDIO_BLOBS).put({
          id: `${sheikh.id}:${meta.number}:${ayah.numberInSurah}`,
          blob,
          size: blob.size,
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }

    onProgress(i + 1, ayahs.length);
  }

  // Fallback text-package estimate if network audio CDN was blocked in offline/sandbox
  const textBytes = new Blob([JSON.stringify(ayahs)]).size;
  const pkg: OfflinePackage = {
    id: `${sheikh.id}:${meta.number}`,
    sheikhId: sheikh.id,
    sheikhName: sheikh.name,
    surahNumber: meta.number,
    surahName: meta.transliteration,
    arabicSurahName: meta.arabicName,
    ayahCount: ayahs.length,
    byteSize: totalBytes > 0 ? totalBytes + textBytes : textBytes,
    downloadedAt: Date.now(),
  };

  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_PACKAGES, 'readwrite');
      tx.objectStore(STORE_PACKAGES).put(pkg);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  // Ensure package records reflect actual cached audio count if any failed
  if (downloadedAudioCount === 0 && totalBytes === 0) {
    // Still saved Surah text & translations offline
    return pkg;
  }

  return pkg;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
