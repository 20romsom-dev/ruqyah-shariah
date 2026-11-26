import { buildAyahAudioUrl } from '../data/reciters';
import type { MushafSurah } from './mushafTypes';

const CACHE_PREFIX = 'mushaf_offline_reciter_v1_';
const META_STORAGE_KEY = 'mushaf_offline_meta_v1';

export interface OfflineReciterMeta {
  cachedSurahs: number[];
  cachedAyahsCount: number;
  updatedAt: number;
}

function loadAllMeta(): Record<string, OfflineReciterMeta> {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAllMeta(meta: Record<string, OfflineReciterMeta>) {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota warnings on metadata
  }
}

export function getReciterOfflineMeta(reciterFolder: string): OfflineReciterMeta {
  const all = loadAllMeta();
  return (
    all[reciterFolder] || {
      cachedSurahs: [],
      cachedAyahsCount: 0,
      updatedAt: 0,
    }
  );
}

/**
 * Resolves a playable URL for an Ayah:
 * 1. Checks persistent CacheStorage first (works 100% when Internet is disconnected!)
 * 2. Falls back to network CDN URL when online, and caches fetched audio on the fly if desired.
 */
const activeObjectUrls: string[] = [];

export async function resolveMushafAudioPlayableUrl(
  reciterFolder: string,
  surahNum: number,
  ayahNum: number
): Promise<string> {
  const remoteUrl = buildAyahAudioUrl(reciterFolder, surahNum, ayahNum);
  if (typeof caches === 'undefined') return remoteUrl;

  try {
    const cache = await caches.open(`${CACHE_PREFIX}${reciterFolder}`);
    const match = await cache.match(remoteUrl);
    if (match) {
      const blob = await match.blob();
      const objUrl = URL.createObjectURL(blob);
      activeObjectUrls.push(objUrl);
      // Keep memory bounded by revoking old object URLs
      if (activeObjectUrls.length > 16) {
        const old = activeObjectUrls.shift();
        if (old) URL.revokeObjectURL(old);
      }
      return objUrl;
    }
  } catch {
    // fallback to remoteUrl
  }
  return remoteUrl;
}

export interface DownloadProgressInfo {
  done: number;
  total: number;
  currentSurahName: string;
  failed: number;
}

/**
 * Downloads a specific list of Surahs (1 Surah, 1 Juz, or all 114 Surahs of the Holy Quran!)
 * for the selected Sheikh into persistent offline CacheStorage with abort/pause support.
 */
export async function downloadReciterSurahsOffline(
  reciterFolder: string,
  surahsToDownload: MushafSurah[],
  signal: AbortSignal,
  onProgress: (info: DownloadProgressInfo) => void
): Promise<void> {
  if (typeof caches === 'undefined') {
    throw new Error('التخزين دون اتصال غير مدعوم في هذا المتصفح');
  }

  const cache = await caches.open(`${CACHE_PREFIX}${reciterFolder}`);
  const allMeta = loadAllMeta();
  const recMeta = allMeta[reciterFolder] || {
    cachedSurahs: [],
    cachedAyahsCount: 0,
    updatedAt: Date.now(),
  };
  const cachedSet = new Set<number>(recMeta.cachedSurahs);

  // Build list of tasks (always include Bismillah 1:1 first)
  const queue: { surahNum: number; surahName: string; ayahNum: number; isLastInSurah: boolean }[] = [
    { surahNum: 1, surahName: 'البسملة', ayahNum: 1, isLastInSurah: false },
  ];

  for (const s of surahsToDownload) {
    for (let i = 0; i < s.a.length; i++) {
      const ayahNum = s.a[i][0];
      queue.push({
        surahNum: s.n,
        surahName: s.ar,
        ayahNum,
        isLastInSurah: i === s.a.length - 1,
      });
    }
  }

  const total = queue.length;
  let done = 0;
  let failed = 0;
  let cursor = 0;
  const surahFailCount = new Map<number, number>();

  const workerCount = 6;

  const worker = async () => {
    while (!signal.aborted) {
      const idx = cursor++;
      if (idx >= total) break;

      const task = queue[idx];
      const url = buildAyahAudioUrl(reciterFolder, task.surahNum, task.ayahNum);

      try {
        const existing = await cache.match(url);
        if (!existing) {
          const resp = await fetch(url, { signal, mode: 'cors' });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          await cache.put(url, resp);
          recMeta.cachedAyahsCount += 1;
        }
      } catch (err) {
        if (signal.aborted) return;
        failed += 1;
        surahFailCount.set(task.surahNum, (surahFailCount.get(task.surahNum) || 0) + 1);
      }

      done += 1;
      if (task.isLastInSurah && !surahFailCount.get(task.surahNum)) {
        cachedSet.add(task.surahNum);
        recMeta.cachedSurahs = Array.from(cachedSet).sort((a, b) => a - b);
        recMeta.updatedAt = Date.now();
        allMeta[reciterFolder] = recMeta;
        saveAllMeta(allMeta);
      }

      if (done % 4 === 0 || done === total) {
        onProgress({
          done,
          total,
          currentSurahName: task.surahName,
          failed,
        });
      }
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  recMeta.cachedSurahs = Array.from(cachedSet).sort((a, b) => a - b);
  recMeta.updatedAt = Date.now();
  allMeta[reciterFolder] = recMeta;
  saveAllMeta(allMeta);
}

export async function clearReciterOfflineCache(reciterFolder: string): Promise<void> {
  if (typeof caches !== 'undefined') {
    await caches.delete(`${CACHE_PREFIX}${reciterFolder}`);
  }
  const allMeta = loadAllMeta();
  delete allMeta[reciterFolder];
  saveAllMeta(allMeta);
}
