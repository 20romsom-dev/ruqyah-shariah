import { Capacitor } from '@capacitor/core';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';
import rawTranscripts from './adhkarCinemaTranscripts.json';

export type AdhkarCinemaKind = 'morning' | 'evening';

export interface AdhkarCinemaCue {
  startSec: number;
  endSec: number;
  title: string;
  text: string;
  category: string;
  repBadge: string;
  image: string;
}

export interface AdhkarReciterOption {
  id: string;
  kind: AdhkarCinemaKind;
  nameAr: string;
  sheikhAr: string;
  isBundled: boolean;
  bundledAssetUrl?: string;
  remoteDownloadUrl?: string;
  fallbackMirrorUrl?: string;
  fileSizeLabel: string;
  durationSec: number;
  hasExactWordSync: boolean;
}

export const ADHKAR_CINEMA_CUES: Record<AdhkarCinemaKind, AdhkarCinemaCue[]> = {
  morning: (rawTranscripts as { morning: AdhkarCinemaCue[]; evening: AdhkarCinemaCue[] }).morning,
  evening: (rawTranscripts as { morning: AdhkarCinemaCue[]; evening: AdhkarCinemaCue[] }).evening,
};

export const ADHKAR_RECITER_OPTIONS: Record<AdhkarCinemaKind, AdhkarReciterOption[]> = {
  morning: [
    {
      id: 'morning_alafasy_bundled',
      kind: 'morning',
      nameAr: 'أذكار الصباح الكاملة — مشاري العفاسي (مُحمّلة أوفلاين بالصور والكتابة المتزامنة)',
      sheikhAr: 'فضيلة الشيخ مشاري راشد العفاسي',
      isBundled: true,
      bundledAssetUrl: '/audio/adhkar/morning_alafasy.mp3',
      fileSizeLabel: '٤.٩ م.ب (مُدمج أوفلاين)',
      durationSec: 1254.9,
      hasExactWordSync: true,
    },
    {
      id: 'morning_fares_dl',
      kind: 'morning',
      nameAr: 'أذكار الصباح — الشيخ فارس عباد (قابل للتنزيل أوفلاين)',
      sheikhAr: 'فضيلة الشيخ فارس عباد',
      isBundled: false,
      remoteDownloadUrl: 'https://archive.org/download/adkar_up_by_ayoub-islam/athkar_05.mp3',
      fileSizeLabel: '٩.٤ م.ب',
      durationSec: 1230,
      hasExactWordSync: false,
    },
    {
      id: 'morning_otaybi_dl',
      kind: 'morning',
      nameAr: 'أذكار الصباح — الشيخ سلمان العتيبي (قابل للتنزيل أوفلاين)',
      sheikhAr: 'فضيلة الشيخ سلمان العتيبي',
      isBundled: false,
      remoteDownloadUrl: 'https://archive.org/download/adkar_up_by_ayoub-islam/athkar_22.mp3',
      fileSizeLabel: '٤.٨ م.ب',
      durationSec: 633,
      hasExactWordSync: false,
    },
  ],
  evening: [
    {
      id: 'evening_alafasy_dl',
      kind: 'evening',
      nameAr: 'أذكار المساء الكاملة — مشاري العفاسي (متزامنة حرفيًا بالصور والكتابة • تُحفظ أوفلاين)',
      sheikhAr: 'فضيلة الشيخ مشاري راشد العفاسي',
      isBundled: false,
      remoteDownloadUrl: 'https://archive.org/download/adkar_up_by_ayoub-islam/athkar_04.mp3',
      fallbackMirrorUrl:
        'https://archive.org/download/adkar_sabah_masae_safar/adkar_affassi_lmasae.mp3',
      fileSizeLabel: '٩.٦ م.ب (يُحمّل مرة واحدة ويعمل أوفلاين للأبد)',
      durationSec: 1257.18,
      hasExactWordSync: true,
    },
    {
      id: 'evening_fares_dl',
      kind: 'evening',
      nameAr: 'أذكار المساء — الشيخ فارس عباد (قابل للتنزيل أوفلاين)',
      sheikhAr: 'فضيلة الشيخ فارس عباد',
      isBundled: false,
      remoteDownloadUrl: 'https://archive.org/download/adkar_up_by_ayoub-islam/athkar_06.mp3',
      fileSizeLabel: '٩.٣ م.ب',
      durationSec: 1225,
      hasExactWordSync: false,
    },
    {
      id: 'evening_otaybi_dl',
      kind: 'evening',
      nameAr: 'أذكار المساء — الشيخ سلمان العتيبي (قابل للتنزيل أوفلاين)',
      sheikhAr: 'فضيلة الشيخ سلمان العتيبي',
      isBundled: false,
      remoteDownloadUrl: 'https://archive.org/download/adkar_up_by_ayoub-islam/athkar_21.mp3',
      fileSizeLabel: '٤.٥ م.ب',
      durationSec: 587,
      hasExactWordSync: false,
    },
  ],
};

const DOWNLOADED_ADHKAR_KEY = 'ruqyah_downloaded_adhkar_cinema_v1';
const ADHKAR_CACHE_BUCKET = 'ruqyah-adhkar-cinema-v1';

export function getDownloadedAdhkarIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DOWNLOADED_ADHKAR_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setAdhkarDownloadedFlag(id: string, flag: boolean) {
  const cur = new Set(getDownloadedAdhkarIds());
  if (flag) cur.add(id);
  else cur.delete(id);
  localStorage.setItem(DOWNLOADED_ADHKAR_KEY, JSON.stringify([...cur]));
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function isAdhkarOptionAvailableOffline(opt: AdhkarReciterOption): Promise<boolean> {
  if (opt.isBundled) return true;
  const relPath = `adhkar/${opt.id}.mp3`;
  if (Capacitor.isNativePlatform()) {
    try {
      const uri = await RuqyahWorshipBridge.getAdhanFileUri(relPath);
      if (uri) return true;
    } catch {
      // ignore
    }
  }
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(ADHKAR_CACHE_BUCKET);
      const match = await cache.match(`/__offline_adhkar__/${opt.id}.mp3`);
      if (match) return true;
    } catch {
      // ignore
    }
  }
  return getDownloadedAdhkarIds().includes(opt.id);
}

export async function downloadAdhkarOptionForOffline(
  opt: AdhkarReciterOption,
  onProgress?: (pct: number) => void
): Promise<string> {
  if (opt.isBundled && opt.bundledAssetUrl) {
    return opt.bundledAssetUrl;
  }
  const urls = [opt.remoteDownloadUrl, opt.fallbackMirrorUrl].filter(Boolean) as string[];
  let lastErr = 'تعذّر الاتصال بالإنترنت لتنزيل الملف الصوتي.';

  for (const targetUrl of urls) {
    try {
      const resp = await fetch(targetUrl);
      if (!resp.ok) {
        lastErr = `تعذّر التنزيل (${resp.status})`;
        continue;
      }
      const total = Number(resp.headers.get('content-length') || 0);
      let blob: Blob;

      if (resp.body && total > 0 && onProgress) {
        const reader = resp.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            onProgress(Math.min(99, Math.round((received / total) * 100)));
          }
        }
        blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
      } else {
        onProgress?.(35);
        blob = await resp.blob();
        onProgress?.(92);
      }

      const buf = await blob.arrayBuffer();
      const relPath = `adhkar/${opt.id}.mp3`;

      if (Capacitor.isNativePlatform()) {
        const b64 = arrayBufferToBase64(buf);
        await RuqyahWorshipBridge.saveAdhanFile(relPath, b64);
      }
      if (typeof caches !== 'undefined') {
        const cache = await caches.open(ADHKAR_CACHE_BUCKET);
        await cache.put(
          `/__offline_adhkar__/${opt.id}.mp3`,
          new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })
        );
      }

      setAdhkarDownloadedFlag(opt.id, true);
      onProgress?.(100);
      return resolveAdhkarPlayableUrl(opt);
    } catch (err) {
      lastErr = err instanceof Error ? err.message : lastErr;
    }
  }

  throw new Error(lastErr);
}

export async function deleteDownloadedAdhkarOption(opt: AdhkarReciterOption): Promise<void> {
  if (opt.isBundled) return;
  const relPath = `adhkar/${opt.id}.mp3`;
  if (Capacitor.isNativePlatform()) {
    await RuqyahWorshipBridge.deleteAdhanFile(relPath).catch(() => {});
  }
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(ADHKAR_CACHE_BUCKET);
      await cache.delete(`/__offline_adhkar__/${opt.id}.mp3`);
    } catch {
      // ignore
    }
  }
  setAdhkarDownloadedFlag(opt.id, false);
}

export async function resolveAdhkarPlayableUrl(opt: AdhkarReciterOption): Promise<string> {
  if (opt.isBundled && opt.bundledAssetUrl) {
    return opt.bundledAssetUrl;
  }
  const relPath = `adhkar/${opt.id}.mp3`;
  if (Capacitor.isNativePlatform()) {
    try {
      const uri = await RuqyahWorshipBridge.getAdhanFileUri(relPath);
      if (uri) return Capacitor.convertFileSrc(uri);
    } catch {
      // ignore
    }
  }
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(ADHKAR_CACHE_BUCKET);
      const match = await cache.match(`/__offline_adhkar__/${opt.id}.mp3`);
      if (match) {
        const blob = await match.blob();
        return URL.createObjectURL(blob);
      }
    } catch {
      // ignore
    }
  }
  return opt.remoteDownloadUrl || '/audio/adhkar/morning_alafasy.mp3';
}

export function findActiveAdhkarCue(
  kind: AdhkarCinemaKind,
  currentSec: number,
  durationScale = 1
): { index: number; cue: AdhkarCinemaCue } {
  const cues = ADHKAR_CINEMA_CUES[kind];
  const mappedSec = currentSec / Math.max(0.25, durationScale);
  for (let i = 0; i < cues.length; i++) {
    if (mappedSec >= cues[i].startSec && mappedSec < cues[i].endSec) {
      return { index: i, cue: cues[i] };
    }
  }
  for (let i = cues.length - 1; i >= 0; i--) {
    if (mappedSec >= cues[i].startSec) {
      return { index: i, cue: cues[i] };
    }
  }
  return { index: 0, cue: cues[0] };
}
