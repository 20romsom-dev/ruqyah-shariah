import { useEffect, useState } from 'react';
import { RuqyahWorshipBridge } from './nativeWorshipBridge';

export interface QuranRadioStation {
  id: string;
  name: string;
  location: string;
  badge: string;
  url: string;
  fallbackUrl?: string;
}

export const QURAN_RADIO_STATIONS: QuranRadioStation[] = [
  {
    id: 'cairo',
    name: 'إذاعة القرآن الكريم من القاهرة',
    location: 'جمهورية مصر العربية • البث المباشر الرسمي',
    badge: 'الأشهر • مباشر',
    url: 'https://radio.xecod.com/station/quran-cairo',
    fallbackUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
  },
  {
    id: 'makkah',
    name: 'إذاعة القرآن الكريم من مكة المكرمة',
    location: 'المملكة العربية السعودية • بث مباشر',
    badge: 'الحرم المكي',
    url: 'https://stream.radiojar.com/0tpy1h0kxtzuv',
    fallbackUrl: 'https://qurango.net/radio/tarateel',
  },
  {
    id: 'ahmad_nufais',
    name: 'إذاعة الشيخ أحمد النفيس',
    location: 'تلاوات خاشعة ومؤثرة على مدار الساعة',
    badge: 'أحمد النفيس',
    url: 'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3',
    fallbackUrl: 'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/018.mp3',
  },
  {
    id: 'alafasy',
    name: 'إذاعة الشيخ مشاري راشد العفاسي',
    location: 'تلاوات خاشعة على مدار الساعة',
    badge: 'العفاسي',
    url: 'https://qurango.net/radio/mishary_alafasi',
  },
  {
    id: 'abdulbasit',
    name: 'إذاعة الشيخ عبد الباسط عبد الصمد',
    location: 'المصحف المجوّد • مدرسة التلاوة المصرية',
    badge: 'مجوّد',
    url: 'https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad',
  },
  {
    id: 'albanna',
    name: 'إذاعة الشيخ محمود علي البنا',
    location: 'تلاوات مجوّدة نادرة وخشوع',
    badge: 'مجوّد',
    url: 'https://qurango.net/radio/mahmoud_ali__albanna_mojawwad',
  },
  {
    id: 'tarateel',
    name: 'إذاعة التراتيل الخاشعة المختارة',
    location: 'نخبة قراء العالم الإسلامي',
    badge: 'تراتيل',
    url: 'https://qurango.net/radio/tarateel',
  },
  {
    id: 'sakeenah',
    name: 'إذاعة آيات السكينة والطمأنينة',
    location: 'للهدوء والانشراح وتدبر الآيات',
    badge: 'سكينة',
    url: 'https://qurango.net/radio/sakeenah',
  },
  {
    id: 'tafseer',
    name: 'إذاعة تفسير القرآن الكريم',
    location: 'شرح وتفسير الآيات الكريمة على مدار اليوم',
    badge: 'تفسير',
    url: 'https://qurango.net/radio/tafseer',
  },
];

export type QuranRadioStatus = 'idle' | 'connecting' | 'playing' | 'error';

export interface QuranRadioSnapshot {
  station: QuranRadioStation;
  stationIndex: number;
  status: QuranRadioStatus;
  muted: boolean;
  errorMsg: string;
  liveSessionCount: number;
}

class QuranRadioController {
  private stationIndex = 0;
  private status: QuranRadioStatus = 'idle';
  private muted = false;
  private errorMsg = '';
  private liveSessionCount = 0;
  private webAudio: HTMLAudioElement | null = null;
  private usedFallback = false;
  private listeners = new Set<() => void>();
  private initialized = false;

  private ensureInit() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // Listen for Spotify-style native Android lock-screen / notification state updates
    window.addEventListener('islamnow-radio-state', (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail as { stationId?: string; status?: string } | undefined;
      if (!detail) return;
      if (detail.stationId) {
        const idx = QURAN_RADIO_STATIONS.findIndex((s) => s.id === detail.stationId);
        if (idx >= 0) this.stationIndex = idx;
      }
      if (detail.status === 'playing' || detail.status === 'connecting' || detail.status === 'idle' || detail.status === 'error') {
        this.status = detail.status;
        if (detail.status === 'error') {
          this.errorMsg = 'تعذر الاتصال بالبث المباشر الآن — تأكد من الإنترنت واضغط تشغيل لإعادة التحميل.';
        } else {
          this.errorMsg = '';
        }
      }
      this.emit();
    });

    // Listen for global stop-all-audio (e.g. Adhan, Mushaf reciter, Kids video)
    window.addEventListener('ruqyah-stop-all-audio', (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail as { source?: string } | undefined;
      if (detail?.source === 'quran-radio') return;
      if (this.status === 'playing' || this.status === 'connecting') {
        this.stop(true);
      }
    });

    // Sync initial native radio state if Android service was already playing in background
    if (RuqyahWorshipBridge.isNative()) {
      RuqyahWorshipBridge.radioGetState()
        .then((st) => {
          if (st.stationId) {
            const idx = QURAN_RADIO_STATIONS.findIndex((s) => s.id === st.stationId);
            if (idx >= 0) this.stationIndex = idx;
          }
          if (st.status === 'playing' || st.status === 'connecting' || st.status === 'idle' || st.status === 'error') {
            this.status = st.status;
          }
          this.emit();
        })
        .catch(() => {});
    }
  }

  public getSnapshot(): QuranRadioSnapshot {
    this.ensureInit();
    return {
      station: QURAN_RADIO_STATIONS[this.stationIndex] || QURAN_RADIO_STATIONS[0],
      stationIndex: this.stationIndex,
      status: this.status,
      muted: this.muted,
      errorMsg: this.errorMsg,
      liveSessionCount: this.liveSessionCount,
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

  private buildLiveUrl(rawUrl: string): string {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}live=${Date.now()}`;
  }

  private updateBrowserMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const st = QURAN_RADIO_STATIONS[this.stationIndex];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: st.name,
        artist: st.location,
        album: 'إسلام ناو | Islam Now',
        artwork: [
          { src: '/art/icon-quran-radio.webp', sizes: '512x512', type: 'image/webp' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState =
        this.status === 'playing' ? 'playing' : this.status === 'idle' ? 'paused' : 'none';
      navigator.mediaSession.setActionHandler('play', () => this.play(st.id));
      navigator.mediaSession.setActionHandler('pause', () => this.stop(false));
      navigator.mediaSession.setActionHandler('stop', () => this.stop(true));
      navigator.mediaSession.setActionHandler('nexttrack', () => this.next());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.prev());
    } catch {
      // ignore unsupported mediaSession actions
    }
  }

  public play(stationId?: string, useFallback = false) {
    this.ensureInit();
    if (stationId) {
      const idx = QURAN_RADIO_STATIONS.findIndex((s) => s.id === stationId);
      if (idx >= 0) this.stationIndex = idx;
    }
    const st = QURAN_RADIO_STATIONS[this.stationIndex];

    // Stop any other audio in the app (Mushaf / Ruqyah / Kids video)
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'quran-radio' } }));

    this.liveSessionCount += 1;
    this.status = 'connecting';
    this.errorMsg = '';
    this.emit();

    // On Android Native: run in Spotify/Deezer-style Foreground Service (lock screen + notification shade)
    if (RuqyahWorshipBridge.isNative()) {
      RuqyahWorshipBridge.radioPlay(st.id).catch(() => {
        this.status = 'error';
        this.errorMsg = 'تعذر تشغيل خدمة الراديو في الخلفية.';
        this.emit();
      });
      return;
    }

    // Web / PWA persistent singleton <audio>
    if (!this.webAudio) {
      this.webAudio = new Audio();
      this.webAudio.preload = 'none';
    }
    const a = this.webAudio;
    try {
      a.pause();
      a.removeAttribute('src');
      a.src = '';
      a.load();
    } catch {
      // ignore
    }

    this.usedFallback = useFallback;
    const targetUrl = useFallback && st.fallbackUrl ? st.fallbackUrl : st.url;
    a.muted = this.muted;
    a.src = this.buildLiveUrl(targetUrl);
    a.load();

    a.onplaying = () => {
      this.status = 'playing';
      this.errorMsg = '';
      this.updateBrowserMediaSession();
      this.emit();
    };
    a.onwaiting = () => {
      if (this.status !== 'idle') {
        this.status = 'connecting';
        this.emit();
      }
    };
    a.onerror = () => {
      if (!this.usedFallback && st.fallbackUrl) {
        this.play(st.id, true);
        return;
      }
      this.status = 'error';
      this.errorMsg = 'تعذر الاتصال بالبث المباشر الآن — تأكد من اتصال الإنترنت ثم اضغط تشغيل.';
      this.emit();
    };

    a.play().catch(() => {
      if (!this.usedFallback && st.fallbackUrl) {
        this.play(st.id, true);
        return;
      }
      this.status = 'error';
      this.errorMsg = 'اضغط زر «تشغيل البث المباشر» مرة أخرى لبدء الاتصال بالراديو.';
      this.emit();
    });
  }

  public stop(dismissNotification = false) {
    this.ensureInit();
    if (RuqyahWorshipBridge.isNative()) {
      if (dismissNotification) {
        RuqyahWorshipBridge.radioStop().catch(() => {});
      } else {
        RuqyahWorshipBridge.radioPause().catch(() => {});
      }
    }
    if (this.webAudio) {
      try {
        this.webAudio.pause();
        this.webAudio.removeAttribute('src');
        this.webAudio.src = '';
        this.webAudio.load();
      } catch {
        // ignore
      }
    }
    this.status = 'idle';
    this.errorMsg = '';
    this.updateBrowserMediaSession();
    this.emit();
  }

  public togglePlay() {
    if (this.status === 'playing' || this.status === 'connecting') {
      this.stop(false);
    } else {
      this.play(QURAN_RADIO_STATIONS[this.stationIndex].id, false);
    }
  }

  public next() {
    this.ensureInit();
    this.stationIndex = (this.stationIndex + 1) % QURAN_RADIO_STATIONS.length;
    if (RuqyahWorshipBridge.isNative()) {
      this.status = 'connecting';
      this.liveSessionCount += 1;
      this.emit();
      RuqyahWorshipBridge.radioNext().catch(() => {});
      return;
    }
    this.play(QURAN_RADIO_STATIONS[this.stationIndex].id, false);
  }

  public prev() {
    this.ensureInit();
    this.stationIndex = (this.stationIndex - 1 + QURAN_RADIO_STATIONS.length) % QURAN_RADIO_STATIONS.length;
    if (RuqyahWorshipBridge.isNative()) {
      this.status = 'connecting';
      this.liveSessionCount += 1;
      this.emit();
      RuqyahWorshipBridge.radioPrev().catch(() => {});
      return;
    }
    this.play(QURAN_RADIO_STATIONS[this.stationIndex].id, false);
  }

  public toggleMute() {
    this.muted = !this.muted;
    if (this.webAudio) {
      this.webAudio.muted = this.muted;
    }
    this.emit();
  }
}

export const quranRadioController = new QuranRadioController();

export function useQuranRadio(): QuranRadioSnapshot {
  const [snap, setSnap] = useState<QuranRadioSnapshot>(() => quranRadioController.getSnapshot());
  useEffect(() => {
    setSnap(quranRadioController.getSnapshot());
    return quranRadioController.subscribe(() => {
      setSnap(quranRadioController.getSnapshot());
    });
  }, []);
  return snap;
}
