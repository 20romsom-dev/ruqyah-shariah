import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Sparkles,
  ShieldCheck,
  List,
  Loader2,
  Repeat,
  ExternalLink,
  Volume2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  NUFAIS_CINEMA_ITEMS,
  NUFAIS_CINEMA_GALLERY,
  NUFAIS_CINEMA_TRACKS,
  NUFAIS_YOUTUBE_LINKS,
  type NufaisCinemaKind,
  type NufaisCinemaVerseItem,
} from '../data/nufaisCinemaData';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';
import { toArabicDigits } from '../utils/arabicNumerals';

interface NufaisCinemaModalProps {
  isOpen: boolean;
  initialKind?: NufaisCinemaKind;
  autoPlay?: boolean;
  onClose: () => void;
}

/** Strips Arabic harakat/marks only for measuring relative spoken length of each word */
function cleanArabicWeight(word: string): number {
  const base = word.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
  return Math.max(2, base.length);
}

const AUDIO_CACHE_NAME = 'islamnow-nufais-audio-v1';

async function resolveNufaisAudioSource(kind: NufaisCinemaKind): Promise<string> {
  const track = NUFAIS_CINEMA_TRACKS[kind];
  const candidates = RuqyahWorshipBridge.isNative()
    ? [track.primaryUrl, track.fallbackUrl]
    : [track.localPath, track.primaryUrl, track.fallbackUrl];

  // Check offline Cache Storage first for instant offline playback
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      for (const url of candidates) {
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          const blob = await hit.blob();
          return URL.createObjectURL(blob);
        }
      }
    } catch {
      // ignore cache errors
    }
  }

  // Background cache warm-up (non-blocking) for future offline plays
  if (typeof caches !== 'undefined') {
    caches
      .open(AUDIO_CACHE_NAME)
      .then((cache) => {
        cache.add(candidates[0]).catch(() => {
          if (candidates[1]) cache.add(candidates[1]).catch(() => {});
        });
      })
      .catch(() => {});
  }

  return candidates[0];
}

export const NufaisCinemaModal: React.FC<NufaisCinemaModalProps> = ({
  isOpen,
  initialKind = 'sakinah',
  autoPlay = false,
  onClose,
}) => {
  const [kind, setKind] = useState<NufaisCinemaKind>(initialKind);
  const [verseIdx, setVerseIdx] = useState<number>(0);
  const [cycleNum, setCycleNum] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [repeatCurrent, setRepeatCurrent] = useState<boolean>(false);
  const [showList, setShowList] = useState<boolean>(false);
  const [verseProgress, setVerseProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subImageStep, setSubImageStep] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const loadedKindRef = useRef<NufaisCinemaKind | null>(null);
  const fallbackAttemptedRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const verseIdxRef = useRef<number>(0);
  const cycleNumRef = useRef<number>(1);
  const kindRef = useRef<NufaisCinemaKind>(initialKind);
  const repeatRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);

  const track = NUFAIS_CINEMA_TRACKS[kind];
  const items: NufaisCinemaVerseItem[] = NUFAIS_CINEMA_ITEMS[kind];
  const activeVerse: NufaisCinemaVerseItem = items[verseIdx] || items[0];

  useEffect(() => {
    verseIdxRef.current = verseIdx;
  }, [verseIdx]);

  useEffect(() => {
    cycleNumRef.current = cycleNum;
  }, [cycleNum]);

  useEffect(() => {
    kindRef.current = kind;
  }, [kind]);

  useEffect(() => {
    repeatRef.current = repeatCurrent;
  }, [repeatCurrent]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Split active verse/dua into Arabic words + cumulative weights for accurate word-by-word focus
  const wordMeta = useMemo(() => {
    const words = activeVerse.text.trim().split(/\s+/);
    const weights = words.map(cleanArabicWeight);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    const ranges = weights.map((w) => {
      const start = acc / total;
      acc += w;
      const end = acc / total;
      return { start, end };
    });
    return { words, ranges };
  }, [activeVerse.text]);

  const activeWordIdx = useMemo(() => {
    if (!isPlaying && verseProgress <= 0.001) return -1;
    const idx = wordMeta.ranges.findIndex(
      (r) => verseProgress >= r.start && verseProgress < r.end
    );
    if (idx !== -1) return idx;
    return verseProgress >= 0.99 ? wordMeta.words.length - 1 : 0;
  }, [isPlaying, verseProgress, wordMeta]);

  // Dynamic background image: each item has its own scenic artwork, plus smooth mid-segment variation on longer passages
  const currentBgImage = useMemo(() => {
    if (subImageStep === 0 && cycleNum === 1) return activeVerse.bgImage;
    const baseIdx = NUFAIS_CINEMA_GALLERY.indexOf(activeVerse.bgImage);
    const offset = subImageStep + (cycleNum - 1) * 3;
    const nextIdx = (Math.max(0, baseIdx) + offset) % NUFAIS_CINEMA_GALLERY.length;
    return NUFAIS_CINEMA_GALLERY[nextIdx];
  }, [activeVerse.bgImage, subImageStep, cycleNum]);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    stopRaf();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setIsLoading(false);
  }, [stopRaf]);

  const loadAndPlayAtSec = useCallback(
    async (targetKind: NufaisCinemaKind, targetSec: number, targetIdx: number) => {
      const targetTrack = NUFAIS_CINEMA_TRACKS[targetKind];
      setKind(targetKind);
      kindRef.current = targetKind;
      setVerseIdx(targetIdx);
      verseIdxRef.current = targetIdx;
      setVerseProgress(0);
      setSubImageStep(0);
      setErrorMsg(null);

      // Stop other app audio (e.g. radio / adhan)
      try {
        window.dispatchEvent(new CustomEvent('islamnow-stop-radio'));
      } catch {
        // ignore
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.preload = 'auto';
      }
      const audio = audioRef.current;

      const seekAndPlay = () => {
        try {
          audio.currentTime = Math.max(0, targetSec);
        } catch {
          // ignore if seekable not ready yet
        }
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            setIsLoading(false);
            setIsPlaying(true);
          }).catch(() => {
            setIsLoading(false);
            setIsPlaying(false);
            setErrorMsg('اضغط زر التشغيل لبدء التلاوة الأصلية للشيخ أحمد النفيس.');
          });
        } else {
          setIsLoading(false);
          setIsPlaying(true);
        }
      };

      if (loadedKindRef.current === targetKind && audio.readyState >= 1) {
        setIsLoading(false);
        seekAndPlay();
        return;
      }

      setIsLoading(true);
      fallbackAttemptedRef.current = false;
      loadedKindRef.current = targetKind;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }

      const resolvedUrl = await resolveNufaisAudioSource(targetKind);
      if (resolvedUrl.startsWith('blob:')) {
        blobUrlRef.current = resolvedUrl;
      }

      audio.src = resolvedUrl;
      audio.onloadedmetadata = () => {
        seekAndPlay();
      };
      audio.onerror = () => {
        if (!fallbackAttemptedRef.current) {
          fallbackAttemptedRef.current = true;
          audio.src = targetTrack.fallbackUrl;
          audio.load();
          return;
        }
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMsg('تحقق من اتصال الإنترنت لتحميل التسجيل الصوتي الأصلي للشيخ أحمد النفيس.');
      };
      audio.load();
    },
    []
  );

  // Sync progress loop at 60fps: tracks exact live audio.currentTime -> active verse + active word + seamless 8x/4x loop
  useEffect(() => {
    stopRaf();
    if (!isOpen || !isPlaying) return;

    const tick = () => {
      const audio = audioRef.current;
      const curKind = kindRef.current;
      const curTrack = NUFAIS_CINEMA_TRACKS[curKind];
      const list = NUFAIS_CINEMA_ITEMS[curKind];

      if (audio && list.length > 0) {
        const t = audio.currentTime;

        // If user enabled "Repeat single segment"
        if (repeatRef.current) {
          const curItem = list[verseIdxRef.current];
          if (curItem && t >= curItem.endSec - 0.08) {
            audio.currentTime = Math.max(0, curItem.startSec);
            setVerseProgress(0);
            rafRef.current = requestAnimationFrame(tick);
            return;
          }
        }

        // Seamless cycle loop matching the full YouTube video (8x = 32:45 for Sakinah, 4x = 60:00 for Ruqyah)
        if (t >= curTrack.cycleEndSec - 0.1 || audio.ended) {
          const nextCycle = cycleNumRef.current + 1;
          if (nextCycle <= curTrack.totalCycles) {
            setCycleNum(nextCycle);
            cycleNumRef.current = nextCycle;
            const loopIdx = list.findIndex((item) => item.startSec >= curTrack.loopStartSec - 0.2);
            const targetIdx = loopIdx >= 0 ? loopIdx : 0;
            setVerseIdx(targetIdx);
            verseIdxRef.current = targetIdx;
            setVerseProgress(0);
            setSubImageStep(0);
            audio.currentTime = curTrack.loopStartSec;
            audio.play().catch(() => {});
            rafRef.current = requestAnimationFrame(tick);
            return;
          } else {
            stopAudio();
            setVerseProgress(1);
            window.setTimeout(() => {
              onClose();
              RuqyahWorshipBridge.releaseScreen(true);
            }, 2000);
            return;
          }
        }

        // Find exact segment matching current playback time
        let foundIdx = list.findIndex((item) => t >= item.startSec && t < item.endSec);
        if (foundIdx === -1) {
          foundIdx = t < list[0].startSec ? 0 : list.length - 1;
        }
        if (foundIdx !== verseIdxRef.current) {
          setVerseIdx(foundIdx);
          verseIdxRef.current = foundIdx;
          setSubImageStep(0);
        }

        const v = list[foundIdx];
        const dur = Math.max(0.5, v.endSec - v.startSec);
        const elapsed = Math.max(0, t - v.startSec);
        const frac = Math.max(0, Math.min(1, elapsed / dur));
        setVerseProgress(frac);

        // Smooth ambient background shift on longer passages (> 20s)
        if (dur > 20) {
          const step = Math.floor(elapsed / 14);
          setSubImageStep((prev) => (prev === step ? prev : step));
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => stopRaf();
  }, [isOpen, isPlaying, stopAudio, stopRaf]);

  // Handle open / close lifecycle
  useEffect(() => {
    if (isOpen) {
      setKind(initialKind);
      kindRef.current = initialKind;
      setVerseIdx(0);
      verseIdxRef.current = 0;
      setCycleNum(1);
      cycleNumRef.current = 1;
      setVerseProgress(0);
      setSubImageStep(0);
      setErrorMsg(null);
      if (autoPlay) {
        const t = window.setTimeout(() => {
          loadAndPlayAtSec(initialKind, 0, 0);
        }, 200);
        return () => window.clearTimeout(t);
      }
    } else {
      stopAudio();
      loadedKindRef.current = null;
      if (audioRef.current) {
        audioRef.current.src = '';
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    }
  }, [isOpen, initialKind, autoPlay, loadAndPlayAtSec, stopAudio]);

  // Listen to global audio stop (Flip-to-silence / Adhan priority)
  useEffect(() => {
    const onStopAll = () => stopAudio();
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
  }, [stopAudio]);

  // Listen to Android hardware Back button
  useEffect(() => {
    if (!isOpen) return;
    const onAndroidBack = (e: Event) => {
      e.preventDefault();
      if (showList) {
        setShowList(false);
      } else {
        stopAudio();
        onClose();
      }
    };
    window.addEventListener('islamnow-android-back', onAndroidBack);
    return () => window.removeEventListener('islamnow-android-back', onAndroidBack);
  }, [isOpen, showList, stopAudio, onClose]);

  if (!isOpen) return null;

  const handleTogglePlay = () => {
    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
    } else if (audioRef.current && loadedKindRef.current === kind && audioRef.current.readyState >= 1) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => loadAndPlayAtSec(kind, activeVerse.startSec, verseIdx));
    } else {
      loadAndPlayAtSec(kind, activeVerse.startSec, verseIdx);
    }
  };

  const handleSwitchKind = (nextKind: NufaisCinemaKind) => {
    if (nextKind === kind) return;
    const wasPlaying = isPlayingRef.current;
    stopAudio();
    loadedKindRef.current = null;
    setKind(nextKind);
    kindRef.current = nextKind;
    setVerseIdx(0);
    verseIdxRef.current = 0;
    setCycleNum(1);
    cycleNumRef.current = 1;
    setVerseProgress(0);
    setSubImageStep(0);
    if (wasPlaying) {
      window.setTimeout(() => loadAndPlayAtSec(nextKind, 0, 0), 120);
    }
  };

  const handlePrev = () => {
    const nextIdx = verseIdx > 0 ? verseIdx - 1 : items.length - 1;
    loadAndPlayAtSec(kind, items[nextIdx].startSec, nextIdx);
  };

  const handleNext = () => {
    const nextIdx = verseIdx + 1 < items.length ? verseIdx + 1 : 0;
    loadAndPlayAtSec(kind, items[nextIdx].startSec, nextIdx);
  };

  const handleJumpWord = (wordIndex: number) => {
    const range = wordMeta.ranges[wordIndex];
    if (!range) return;
    const dur = Math.max(0.5, activeVerse.endSec - activeVerse.startSec);
    const targetSec = activeVerse.startSec + range.start * dur;
    if (audioRef.current && loadedKindRef.current === kind && audioRef.current.readyState >= 1) {
      audioRef.current.currentTime = targetSec;
      setVerseProgress(range.start);
      if (!isPlaying) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    } else {
      loadAndPlayAtSec(kind, targetSec, verseIdx);
    }
  };

  const overallPercent = Math.round(((verseIdx + verseProgress) / items.length) * 100);

  return (
    <div className="nufais-cinema-overlay" dir="rtl" role="dialog" aria-modal="true">
      {/* Dynamic Ken Burns Background Artwork Layer */}
      <div
        key={currentBgImage}
        className="nufais-cinema-bg-layer"
        style={{ backgroundImage: `url(${currentBgImage})` }}
      />
      <div className="nufais-cinema-vignette" />

      {/* Top Header Bar */}
      <header className="nufais-cinema-header">
        <div className="nufais-cinema-brand">
          <img
            src="/art/icon-nufais-cinema.webp"
            alt="الشيخ أحمد النفيس"
            className="nufais-cinema-avatar"
          />
          <div>
            <h2 className="nufais-cinema-title">{track.titleAr}</h2>
            <p className="nufais-cinema-subtitle">{track.subtitleAr}</p>
          </div>
        </div>

        <button
          type="button"
          className="nufais-cinema-close-btn"
          onClick={() => {
            stopAudio();
            onClose();
          }}
          aria-label="إغلاق"
        >
          <X size={20} />
        </button>
      </header>

      {/* Mode Switcher Tabs: Sakinah vs Ruqyah */}
      <div className="nufais-cinema-tabs">
        <button
          type="button"
          className={`nufais-cinema-tab ${kind === 'sakinah' ? 'active' : ''}`}
          onClick={() => handleSwitchKind('sakinah')}
        >
          <Sparkles size={15} />
          <span>آيات السكينة (٣٢:٤٥)</span>
        </button>
        <button
          type="button"
          className={`nufais-cinema-tab ${kind === 'ruqyah' ? 'active' : ''}`}
          onClick={() => handleSwitchKind('ruqyah')}
        >
          <ShieldCheck size={15} />
          <span>الرقية من السنة (٦٠:٠٠)</span>
        </button>
      </div>

      {/* Main Centered Synchronized Verse/Dua Stage */}
      <main className="nufais-cinema-stage">
        <div className="nufais-verse-badge-row">
          <span className="nufais-verse-pill">{activeVerse.label}</span>
          <span className="nufais-verse-counter">
            الدورة {toArabicDigits(cycleNum)} / {toArabicDigits(track.totalCycles)} •{' '}
            {toArabicDigits(verseIdx + 1)} / {toArabicDigits(items.length)}
          </span>
        </div>

        <div className="nufais-verse-card">
          <p className="nufais-verse-text" aria-live="polite">
            {wordMeta.words.map((word, idx) => {
              const cls =
                idx === activeWordIdx
                  ? 'nufais-word nufais-word-active'
                  : idx < activeWordIdx
                  ? 'nufais-word nufais-word-spoken'
                  : 'nufais-word nufais-word-upcoming';
              return (
                <span
                  key={`${verseIdx}-${idx}`}
                  className={cls}
                  onClick={() => handleJumpWord(idx)}
                >
                  {word}{' '}
                </span>
              );
            })}
          </p>

          {/* Current segment progress bar */}
          <div className="nufais-verse-progress-track">
            <div
              className="nufais-verse-progress-fill"
              style={{ width: `${Math.round(verseProgress * 100)}%` }}
            />
          </div>
        </div>

        {errorMsg && <div className="nufais-cinema-error">{errorMsg}</div>}
      </main>

      {/* Bottom Controls Dock */}
      <footer className="nufais-cinema-controls">
        <div className="nufais-cinema-meta-bar">
          <span className="nufais-cinema-meta-chip">
            <Volume2 size={13} />
            {track.durationBadgeAr}
          </span>
          <span className="nufais-cinema-meta-chip">
            <ImageIcon size={13} />
            ٣٢ خلفية مولّدة
          </span>
          <span className="nufais-cinema-meta-chip">
            التقدّم {toArabicDigits(overallPercent)}٪
          </span>
        </div>

        <div className="nufais-cinema-btn-row">
          <button
            type="button"
            className={`nufais-ctrl-icon-btn ${repeatCurrent ? 'active' : ''}`}
            onClick={() => setRepeatCurrent((r) => !r)}
            title="تكرار المقطع الحالي"
          >
            <Repeat size={18} />
          </button>

          <button
            type="button"
            className="nufais-ctrl-icon-btn"
            onClick={handlePrev}
            title="المقطع السابق"
          >
            <SkipForward size={20} />
          </button>

          <button
            type="button"
            className="nufais-ctrl-play-btn"
            onClick={handleTogglePlay}
            disabled={isLoading}
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isLoading ? (
              <Loader2 size={26} className="spin" />
            ) : isPlaying ? (
              <Pause size={26} />
            ) : (
              <Play size={26} />
            )}
          </button>

          <button
            type="button"
            className="nufais-ctrl-icon-btn"
            onClick={handleNext}
            title="المقطع التالي"
          >
            <SkipBack size={20} />
          </button>

          <button
            type="button"
            className={`nufais-ctrl-icon-btn ${showList ? 'active' : ''}`}
            onClick={() => setShowList((s) => !s)}
            title="قائمة الآيات والأدعية"
          >
            <List size={18} />
          </button>
        </div>

        <div className="nufais-cinema-footer-links">
          <a
            href={NUFAIS_YOUTUBE_LINKS[kind]}
            target="_blank"
            rel="noopener noreferrer"
            className="nufais-yt-link"
          >
            <ExternalLink size={15} />
            <span>المصدر الأصلي على يوتيوب</span>
          </a>
        </div>
      </footer>

      {/* Verse/Dua Selector Drawer */}
      {showList && (
        <div className="nufais-list-drawer">
          <div className="nufais-list-drawer-head">
            <h3>
              {kind === 'sakinah' ? 'مقاطع آيات السكينة (٨ دورات)' : 'مقاطع الرقية من السنة (٤ دورات)'} (
              {toArabicDigits(items.length)})
            </h3>
            <button
              type="button"
              className="nufais-list-close"
              onClick={() => setShowList(false)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="nufais-list-scroll">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`nufais-list-row ${idx === verseIdx ? 'active' : ''}`}
                onClick={() => {
                  setShowList(false);
                  loadAndPlayAtSec(kind, item.startSec, idx);
                }}
              >
                <img src={item.bgImage} alt="" className="nufais-list-thumb" />
                <div className="nufais-list-info">
                  <div className="nufais-list-label">
                    {toArabicDigits(idx + 1)}. {item.label}
                  </div>
                  <div className="nufais-list-snippet">{item.text}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
