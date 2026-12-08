import { useEffect, useState } from 'react';
import {
  SHEIKHS_AUDIO_FOLDERS,
  buildSheikhSurahUrl,
  type SheikhFolderProfile,
} from '../data/sheikhsLibraryData';
import quranDataRaw from '../data/quranData.json';

interface RawSurahMeta {
  number: number;
  name: string;
  revelationType: string;
  numberOfAyahs: number;
}

export const ALL_114_SURAHS: RawSurahMeta[] = Object.values(
  (quranDataRaw as { surahs: Record<string, RawSurahMeta> }).surahs
)
  .map((s) => ({
    number: s.number,
    name: s.name,
    revelationType: s.revelationType,
    numberOfAyahs: s.numberOfAyahs,
  }))
  .sort((a, b) => a.number - b.number);

const CACHE_NAME = 'islamnow-sheikhs-offline-v1';

export interface SheikhPlayerSnapshot {
  sheikh: SheikhFolderProfile | null;
  surahNumber: number;
  surahName: string;
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  currentTime: number;
  duration: number;
  errorMsg: string;
  isOfflineTrack: boolean;
}

class SheikhsAudioPlayerController {
  private audio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private sheikh: SheikhFolderProfile | null = null;
  private surahNumber = 1;
  private status: SheikhPlayerSnapshot['status'] = 'idle';
  private currentTime = 0;
  private duration = 0;
  private errorMsg = '';
  private isOfflineTrack = false;
  private listeners = new Set<() => void>();
  private initialized = false;

  private ensureInit() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    window.addEventListener('ruqyah-stop-all-audio', (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail as { source?: string } | undefined;
      if (detail?.source === 'sheikhs-player') return;
      if (this.status === 'playing' || this.status === 'loading') {
        this.pause();
      }
    });
  }

  public getSnapshot(): SheikhPlayerSnapshot {
    this.ensureInit();
    const sMeta = ALL_114_SURAHS[this.surahNumber - 1];
    return {
      sheikh: this.sheikh,
      surahNumber: this.surahNumber,
      surahName: sMeta ? sMeta.name : `سورة ${this.surahNumber}`,
      status: this.status,
      currentTime: this.currentTime,
      duration: this.duration,
      errorMsg: this.errorMsg,
      isOfflineTrack: this.isOfflineTrack,
    };
  }

  public subscribe(fn: () => void): () => void {
    this.ensureInit();
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private revokeObjectUrl() {
    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // ignore
      }
      this.activeObjectUrl = null;
    }
  }

  private updateMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !this.sheikh) return;
    const sMeta = ALL_114_SURAHS[this.surahNumber - 1];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: sMeta ? sMeta.name : `سورة ${this.surahNumber}`,
        artist: this.sheikh.name,
        album: 'إسلام ناو • مكتبة تسجيلات الشيوخ',
        artwork: [
          { src: '/art/icon-sheikhs-folders.webp', sizes: '512x512', type: 'image/webp' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState =
        this.status === 'playing' ? 'playing' : this.status === 'paused' ? 'paused' : 'none';
      navigator.mediaSession.setActionHandler('play', () => this.resume());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.next());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.prev());
    } catch {
      // ignore
    }
  }

  public async playSurah(sheikh: SheikhFolderProfile, surahNumber: number, useFallback = false) {
    this.ensureInit();
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'sheikhs-player' } }));

    this.sheikh = sheikh;
    this.surahNumber = Math.max(1, Math.min(114, surahNumber));
    this.status = 'loading';
    this.errorMsg = '';
    this.currentTime = 0;
    this.duration = 0;
    this.isOfflineTrack = false;
    this.emit();

    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
    }
    const a = this.audio;
    a.pause();
    this.revokeObjectUrl();

    const remoteUrl = buildSheikhSurahUrl(sheikh, this.surahNumber, useFallback);
    let playSrc = remoteUrl;

    // Check offline Cache Storage first!
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(CACHE_NAME);
        const cachedResp = await cache.match(remoteUrl);
        if (cachedResp) {
          const blob = await cachedResp.blob();
          this.activeObjectUrl = URL.createObjectURL(blob);
          playSrc = this.activeObjectUrl;
          this.isOfflineTrack = true;
        }
      } catch {
        // fallback to online
      }
    }

    a.src = playSrc;
    a.onplaying = () => {
      this.status = 'playing';
      this.errorMsg = '';
      this.updateMediaSession();
      this.emit();
    };
    a.onpause = () => {
      if (this.status === 'playing') {
        this.status = 'paused';
        this.updateMediaSession();
        this.emit();
      }
    };
    a.ontimeupdate = () => {
      this.currentTime = a.currentTime || 0;
      this.duration = Number.isFinite(a.duration) ? a.duration : 0;
      this.emit();
    };
    a.onended = () => {
      if (this.sheikh && this.surahNumber < 114) {
        this.playSurah(this.sheikh, this.surahNumber + 1, false);
      } else {
        this.status = 'idle';
        this.emit();
      }
    };
    a.onerror = () => {
      if (!useFallback && sheikh.fallbackBaseUrl) {
        this.playSurah(sheikh, this.surahNumber, true);
        return;
      }
      this.status = 'error';
      this.errorMsg = 'تعذّر تشغيل السورة — تأكد من اتصال الإنترنت أو جرّب التحميل أوفلاين.';
      this.emit();
    };

    a.play().catch(() => {
      if (!useFallback && sheikh.fallbackBaseUrl) {
        this.playSurah(sheikh, this.surahNumber, true);
        return;
      }
      this.status = 'paused';
      this.emit();
    });
  }

  public pause() {
    if (this.audio) this.audio.pause();
    if (this.status === 'playing' || this.status === 'loading') {
      this.status = 'paused';
      this.updateMediaSession();
      this.emit();
    }
  }

  public resume() {
    if (this.audio && this.sheikh) {
      window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'sheikhs-player' } }));
      this.audio.play().catch(() => {});
    }
  }

  public togglePlay() {
    if (this.status === 'playing') {
      this.pause();
    } else if (this.status === 'paused' && this.audio) {
      this.resume();
    } else if (this.sheikh) {
      this.playSurah(this.sheikh, this.surahNumber, false);
    }
  }

  public seekTo(sec: number) {
    if (this.audio && Number.isFinite(sec)) {
      this.audio.currentTime = Math.max(0, sec);
      this.currentTime = this.audio.currentTime;
      this.emit();
    }
  }

  public next() {
    if (!this.sheikh) return;
    const nextNum = this.surahNumber < 114 ? this.surahNumber + 1 : 1;
    this.playSurah(this.sheikh, nextNum, false);
  }

  public prev() {
    if (!this.sheikh) return;
    const prevNum = this.surahNumber > 1 ? this.surahNumber - 1 : 114;
    this.playSurah(this.sheikh, prevNum, false);
  }

  public stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
    }
    this.revokeObjectUrl();
    this.status = 'idle';
    this.currentTime = 0;
    this.duration = 0;
    this.emit();
  }
}

export const sheikhsAudioPlayer = new SheikhsAudioPlayerController();

export function useSheikhsAudioPlayer(): SheikhPlayerSnapshot {
  const [snap, setSnap] = useState<SheikhPlayerSnapshot>(() => sheikhsAudioPlayer.getSnapshot());
  useEffect(() => {
    setSnap(sheikhsAudioPlayer.getSnapshot());
    return sheikhsAudioPlayer.subscribe(() => setSnap(sheikhsAudioPlayer.getSnapshot()));
  }, []);
  return snap;
}

export async function getDownloadedSurahsForSheikh(sheikh: SheikhFolderProfile): Promise<Set<number>> {
  const result = new Set<number>();
  if (typeof caches === 'undefined') return result;
  try {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    const base = sheikh.serverBaseUrl;
    for (const req of keys) {
      if (req.url.startsWith(base)) {
        const m = req.url.match(/\/(\d{3})\.mp3$/);
        if (m) result.add(Number(m[1]));
      }
    }
  } catch {
    // ignore
  }
  return result;
}

export async function downloadSurahOffline(sheikh: SheikhFolderProfile, surahNumber: number): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const primaryUrl = buildSheikhSurahUrl(sheikh, surahNumber, false);
  try {
    const resp = await fetch(primaryUrl);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const cache = await caches.open(CACHE_NAME);
    await cache.put(primaryUrl, resp);
    return true;
  } catch {
    if (sheikh.fallbackBaseUrl) {
      try {
        const fbUrl = buildSheikhSurahUrl(sheikh, surahNumber, true);
        const resp2 = await fetch(fbUrl);
        if (!resp2.ok) return false;
        const cache = await caches.open(CACHE_NAME);
        await cache.put(primaryUrl, resp2);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export async function deleteSurahOffline(sheikh: SheikhFolderProfile, surahNumber: number): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.delete(buildSheikhSurahUrl(sheikh, surahNumber, false));
  } catch {
    // ignore
  }
}

export { SHEIKHS_AUDIO_FOLDERS };
