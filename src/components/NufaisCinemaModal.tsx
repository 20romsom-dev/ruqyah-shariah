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
  NUFAIS_YOUTUBE_LINKS,
  type NufaisCinemaKind,
  type NufaisCinemaVerseItem,
} from '../data/nufaisCinemaData';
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

export const NufaisCinemaModal: React.FC<NufaisCinemaModalProps> = ({
  isOpen,
  initialKind = 'sakinah',
  autoPlay = false,
  onClose,
}) => {
  const [kind, setKind] = useState<NufaisCinemaKind>(initialKind);
  const [verseIdx, setVerseIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [repeatCurrent, setRepeatCurrent] = useState<boolean>(false);
  const [showList, setShowList] = useState<boolean>(false);
  const [verseProgress, setVerseProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subImageStep, setSubImageStep] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedUrlRef = useRef<string>('');
  const rafRef = useRef<number | null>(null);
  const verseIdxRef = useRef<number>(0);
  const kindRef = useRef<NufaisCinemaKind>(initialKind);
  const repeatRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);

  const items: NufaisCinemaVerseItem[] = NUFAIS_CINEMA_ITEMS[kind];
  const activeVerse: NufaisCinemaVerseItem = items[verseIdx] || items[0];

  useEffect(() => {
    verseIdxRef.current = verseIdx;
  }, [verseIdx]);

  useEffect(() => {
    kindRef.current = kind;
  }, [kind]);

  useEffect(() => {
    repeatRef.current = repeatCurrent;
  }, [repeatCurrent]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Split active verse into Arabic words + cumulative weights for accurate word-by-word focus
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

  // Dynamic background image: each verse has its own scenic artwork, and longer verses smoothly cycle additional scenic artworks
  const currentBgImage = useMemo(() => {
    if (subImageStep === 0) return activeVerse.bgImage;
    const baseIdx = NUFAIS_CINEMA_GALLERY.indexOf(activeVerse.bgImage);
    const nextIdx = (Math.max(0, baseIdx) + subImageStep) % NUFAIS_CINEMA_GALLERY.length;
    return NUFAIS_CINEMA_GALLERY[nextIdx];
  }, [activeVerse.bgImage, subImageStep]);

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

  const playVerseAtIndex = useCallback(
    (targetKind: NufaisCinemaKind, targetIdx: number) => {
      const list = NUFAIS_CINEMA_ITEMS[targetKind];
      if (!list || list.length === 0) return;
      const safeIdx = Math.max(0, Math.min(list.length - 1, targetIdx));
      const v = list[safeIdx];

      setKind(targetKind);
      setVerseIdx(safeIdx);
      verseIdxRef.current = safeIdx;
      kindRef.current = targetKind;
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
          audio.currentTime = Math.max(0, v.startSec);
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
            setErrorMsg('تعذّر بدء التلاوة تلقائياً — اضغط زر التشغيل للمتابعة.');
          });
        } else {
          setIsLoading(false);
          setIsPlaying(true);
        }
      };

      if (loadedUrlRef.current === v.audioUrl && audio.readyState >= 1) {
        setIsLoading(false);
        seekAndPlay();
      } else {
        setIsLoading(true);
        loadedUrlRef.current = v.audioUrl;
        audio.src = v.audioUrl;
        audio.onloadedmetadata = () => {
          seekAndPlay();
        };
        audio.onerror = () => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMsg('تحقق من اتصال الإنترنت لتشغيل تلاوة الشيخ أحمد النفيس.');
        };
        audio.load();
      }
    },
    []
  );

  // Sync progress loop at 60fps for smooth word-by-word focus & auto-advance
  useEffect(() => {
    stopRaf();
    if (!isOpen || !isPlaying) return;

    const tick = () => {
      const audio = audioRef.current;
      const list = NUFAIS_CINEMA_ITEMS[kindRef.current];
      const v = list[verseIdxRef.current];
      if (audio && v) {
        const dur = Math.max(0.5, v.endSec - v.startSec);
        const elapsed = audio.currentTime - v.startSec;
        const frac = Math.max(0, Math.min(1, elapsed / dur));
        setVerseProgress(frac);

        // For long verses (>16s), gently shift to a second/third scenic artwork mid-verse
        if (dur > 16) {
          const step = Math.floor(elapsed / 12);
          setSubImageStep((prev) => (prev === step ? prev : step));
        }

        if (audio.currentTime >= v.endSec - 0.12 || audio.ended) {
          if (repeatRef.current) {
            audio.currentTime = Math.max(0, v.startSec);
            setVerseProgress(0);
            setSubImageStep(0);
          } else if (verseIdxRef.current + 1 < list.length) {
            const nextIdx = verseIdxRef.current + 1;
            const nextV = list[nextIdx];
            // Seamless continuation if next verse is immediately contiguous in the same Surah MP3
            if (
              nextV.audioUrl === v.audioUrl &&
              Math.abs(nextV.startSec - v.endSec) <= 2.5
            ) {
              setVerseIdx(nextIdx);
              verseIdxRef.current = nextIdx;
              setVerseProgress(0);
              setSubImageStep(0);
            } else {
              playVerseAtIndex(kindRef.current, nextIdx);
              return;
            }
          } else {
            // Reached end of playlist — loop smoothly to start or stop cleanly
            stopAudio();
            setVerseProgress(1);
            return;
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => stopRaf();
  }, [isOpen, isPlaying, playVerseAtIndex, stopAudio, stopRaf]);

  // Handle open / close lifecycle
  useEffect(() => {
    if (isOpen) {
      setKind(initialKind);
      kindRef.current = initialKind;
      setVerseIdx(0);
      verseIdxRef.current = 0;
      setVerseProgress(0);
      setSubImageStep(0);
      setErrorMsg(null);
      if (autoPlay) {
        const t = window.setTimeout(() => {
          playVerseAtIndex(initialKind, 0);
        }, 220);
        return () => window.clearTimeout(t);
      }
    } else {
      stopAudio();
      loadedUrlRef.current = '';
      if (audioRef.current) {
        audioRef.current.src = '';
      }
    }
  }, [isOpen, initialKind, autoPlay, playVerseAtIndex, stopAudio]);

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
    } else if (
      audioRef.current &&
      loadedUrlRef.current === activeVerse.audioUrl &&
      audioRef.current.currentTime >= activeVerse.startSec &&
      audioRef.current.currentTime < activeVerse.endSec - 0.2
    ) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => playVerseAtIndex(kind, verseIdx));
    } else {
      playVerseAtIndex(kind, verseIdx);
    }
  };

  const handleSwitchKind = (nextKind: NufaisCinemaKind) => {
    if (nextKind === kind) return;
    const wasPlaying = isPlayingRef.current;
    stopAudio();
    setKind(nextKind);
    kindRef.current = nextKind;
    setVerseIdx(0);
    verseIdxRef.current = 0;
    setVerseProgress(0);
    setSubImageStep(0);
    if (wasPlaying) {
      window.setTimeout(() => playVerseAtIndex(nextKind, 0), 120);
    }
  };

  const handlePrev = () => {
    const nextIdx = verseIdx > 0 ? verseIdx - 1 : items.length - 1;
    playVerseAtIndex(kind, nextIdx);
  };

  const handleNext = () => {
    const nextIdx = verseIdx + 1 < items.length ? verseIdx + 1 : 0;
    playVerseAtIndex(kind, nextIdx);
  };

  const handleJumpWord = (wordIndex: number) => {
    const range = wordMeta.ranges[wordIndex];
    if (!range) return;
    const dur = Math.max(0.5, activeVerse.endSec - activeVerse.startSec);
    const targetSec = activeVerse.startSec + range.start * dur;
    if (audioRef.current && loadedUrlRef.current === activeVerse.audioUrl) {
      audioRef.current.currentTime = targetSec;
      setVerseProgress(range.start);
      if (!isPlaying) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    } else {
      playVerseAtIndex(kind, verseIdx);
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
            <h2 className="nufais-cinema-title">
              {kind === 'sakinah' ? 'آيَاتُ السَّكِينَةِ وَالطُّمَأْنِينَةِ' : 'الرُّقْيَةُ الشَّرْعِيَّةُ الشَّامِلَةُ'}
            </h2>
            <p className="nufais-cinema-subtitle">
              بِصَوْتِ الشَّيْخِ أَحْمَد النُّفَيْس • تَرْكِيزٌ كَلِمَةً بِكَلِمَةٍ
            </p>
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
          <span>آيات السكينة ({toArabicDigits(NUFAIS_CINEMA_ITEMS.sakinah.length)})</span>
        </button>
        <button
          type="button"
          className={`nufais-cinema-tab ${kind === 'ruqyah' ? 'active' : ''}`}
          onClick={() => handleSwitchKind('ruqyah')}
        >
          <ShieldCheck size={15} />
          <span>الرقية الشرعية ({toArabicDigits(NUFAIS_CINEMA_ITEMS.ruqyah.length)})</span>
        </button>
      </div>

      {/* Main Centered Synchronized Verse Stage */}
      <main className="nufais-cinema-stage">
        <div className="nufais-verse-badge-row">
          <span className="nufais-verse-pill">
            {activeVerse.label}
          </span>
          <span className="nufais-verse-counter">
            الآية {toArabicDigits(activeVerse.ayahNumber)} • {toArabicDigits(verseIdx + 1)} / {toArabicDigits(items.length)}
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
            <span className="nufais-ayah-ornament">
              ﴿{toArabicDigits(activeVerse.ayahNumber)}﴾
            </span>
          </p>

          {/* Current verse progress bar */}
          <div className="nufais-verse-progress-track">
            <div
              className="nufais-verse-progress-fill"
              style={{ width: `${Math.round(verseProgress * 100)}%` }}
            />
          </div>
        </div>

        {errorMsg && (
          <div className="nufais-cinema-error">
            {errorMsg}
          </div>
        )}
      </main>

      {/* Bottom Controls Dock */}
      <footer className="nufais-cinema-controls">
        <div className="nufais-cinema-meta-bar">
          <span className="nufais-cinema-meta-chip">
            <Volume2 size={13} />
            الشيخ أحمد النفيس
          </span>
          <span className="nufais-cinema-meta-chip">
            <ImageIcon size={13} />
            خلفية {toArabicDigits((verseIdx % 16) + 1)} من {toArabicDigits(NUFAIS_CINEMA_GALLERY.length)}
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
            title="تكرار الآية الحالية"
          >
            <Repeat size={18} />
          </button>

          <button
            type="button"
            className="nufais-ctrl-icon-btn"
            onClick={handlePrev}
            title="الآية السابقة"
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
            title="الآية التالية"
          >
            <SkipBack size={20} />
          </button>

          <button
            type="button"
            className={`nufais-ctrl-icon-btn ${showList ? 'active' : ''}`}
            onClick={() => setShowList((s) => !s)}
            title="قائمة الآيات"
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
            <span>مشاهدة المقطع الأصلي على يوتيوب</span>
          </a>
        </div>
      </footer>

      {/* Verse Selector Drawer */}
      {showList && (
        <div className="nufais-list-drawer">
          <div className="nufais-list-drawer-head">
            <h3>
              {kind === 'sakinah' ? 'قائمة آيات السكينة' : 'قائمة آيات الرقية الشرعية'} ({toArabicDigits(items.length)})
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
                key={`${kind}-${item.surahNumber}-${item.ayahNumber}-${idx}`}
                type="button"
                className={`nufais-list-row ${idx === verseIdx ? 'active' : ''}`}
                onClick={() => {
                  setShowList(false);
                  playVerseAtIndex(kind, idx);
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
