import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Search,
  Volume2,
  Filter,
} from 'lucide-react';
import {
  GHAREEB_AUDIO_URL,
  GHAREEB_TRANSCRIPT,
  GHAREEB_SEGMENTS,
  formatGhareebTimestamp,
  type GhareebTimedSegment,
  type GhareebSegmentCategory,
} from '../data/ghareebMosuliBook';
import { toArabicDigits } from '../utils/arabicNumerals';

interface GhareebMosuliTabViewProps {
  onOpenAsFlipBook: () => void;
}

const CATEGORY_META: Record<
  GhareebSegmentCategory | 'all',
  { labelAr: string; pillClass: string }
> = {
  all: { labelAr: 'الكُلّ', pillClass: 'cat-all' },
  speech: { labelAr: 'كَلَامٌ وَتَقْدِيمٌ', pillClass: 'cat-speech' },
  dua: { labelAr: 'دُعَاءٌ وَاسْتِعَاذَةٌ', pillClass: 'cat-dua' },
  quran: { labelAr: 'قُرْآنٌ كَرِيمٌ', pillClass: 'cat-quran' },
};

export const GhareebMosuliTabView: React.FC<GhareebMosuliTabViewProps> = ({
  onOpenAsFlipBook,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const segNodeMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(GHAREEB_TRANSCRIPT.metadata.durationSec);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [filterCat, setFilterCat] = useState<GhareebSegmentCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showReviewPanel, setShowReviewPanel] = useState(false);

  useEffect(() => {
    const audio = new Audio(GHAREEB_AUDIO_URL);
    audio.preload = 'auto';
    audioRef.current = audio;

    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationSec(audio.duration);
      }
    };
    const onTime = () => {
      setCurrentTimeSec(audio.currentTime);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    const onGlobalStop = () => {
      audio.pause();
      setIsPlaying(false);
    };
    window.addEventListener('ruqyah-stop-all-audio', onGlobalStop);

    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onGlobalStop);
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  // Fine animation-frame sync while playing so highlighting feels instantaneous
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const loop = () => {
      if (audioRef.current) {
        setCurrentTimeSec(audioRef.current.currentTime);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const activeSegment: GhareebTimedSegment | null = useMemo(() => {
    for (let i = 0; i < GHAREEB_SEGMENTS.length; i++) {
      const s = GHAREEB_SEGMENTS[i];
      const nextStart =
        i + 1 < GHAREEB_SEGMENTS.length ? GHAREEB_SEGMENTS[i + 1].startSec : s.endSec + 1.5;
      if (currentTimeSec >= s.startSec - 0.15 && currentTimeSec < Math.max(s.endSec, nextStart - 0.05)) {
        return s;
      }
    }
    return null;
  }, [currentTimeSec]);

  // Auto-scroll active segment smoothly into view when it changes during playback
  const prevActiveIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeSegment || !isPlaying) return;
    if (prevActiveIdRef.current !== activeSegment.id) {
      prevActiveIdRef.current = activeSegment.id;
      const el = segNodeMapRef.current.get(activeSegment.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeSegment, isPlaying]);

  const filteredSegments = useMemo(() => {
    const q = searchQuery.trim();
    return GHAREEB_SEGMENTS.filter((seg) => {
      if (filterCat !== 'all' && seg.category !== filterCat) return false;
      if (!q) return true;
      return (
        seg.spokenText.includes(q) ||
        (seg.quranRef?.label && seg.quranRef.label.includes(q)) ||
        (seg.reviewNote && seg.reviewNote.includes(q))
      );
    });
  }, [filterCat, searchQuery]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.playbackRate = playbackRate;
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  const handleSeekToSegment = (seg: GhareebTimedSegment, autoPlay = true) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seg.startSec;
    setCurrentTimeSec(seg.startSec);
    if (autoPlay) {
      audio.playbackRate = playbackRate;
      audio.play().catch(() => {});
    }
  };

  const handleSkipSegment = (delta: number) => {
    const curIdx = activeSegment
      ? GHAREEB_SEGMENTS.findIndex((s) => s.id === activeSegment.id)
      : 0;
    const nextIdx = Math.max(0, Math.min(GHAREEB_SEGMENTS.length - 1, curIdx + delta));
    handleSeekToSegment(GHAREEB_SEGMENTS[nextIdx], true);
  };

  const handleCycleSpeed = () => {
    const speeds = [1, 0.85, 1.25];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const progressPct = durationSec > 0 ? Math.min(100, (currentTimeSec / durationSec) * 100) : 0;

  return (
    <div className="ghareeb-tab-shell" dir="rtl">
      {/* Header Banner */}
      <div className="ghareeb-hero-header">
        <div className="ghareeb-hero-main">
          <img
            src="/art/icon-ghareeb-mosuli.webp"
            alt="رقية الغريب الموصلي"
            className="ghareeb-hero-icon"
          />
          <div className="ghareeb-hero-titles">
            <span className="ghareeb-offline-pill">
              <CheckCircle2 size={12} /> مدمج بالكامل • يعمل في وضع الطيران دون تنزيل
            </span>
            <h1 className="ghareeb-tab-title">رُقْيَةُ الشَّيْخِ الغَرِيبِ المَوْصِلِيِّ</h1>
            <p className="ghareeb-tab-subtitle">
              تفريغ سماعي كامل من الصفر ({toArabicDigits(GHAREEB_SEGMENTS.length)} فقرة موقّتة) • مصدر المصحف: مصحف المدينة النبوية برواية حفص بالرسم العثماني
            </p>
          </div>
        </div>

        <div className="ghareeb-hero-actions">
          <button
            type="button"
            id="btn-ghareeb-open-flipbook"
            className="topbar-btn gold-accent-btn"
            onClick={onOpenAsFlipBook}
          >
            <BookOpen size={15} />
            <span>عَرْض كَكِتَابٍ ثُلَاثِيِّ الأَبْعَاد</span>
          </button>

          <button
            type="button"
            id="btn-ghareeb-toggle-review"
            className={`topbar-btn ${showReviewPanel ? 'is-enabled listening-master-toggle' : ''}`}
            onClick={() => setShowReviewPanel((v) => !v)}
          >
            <AlertCircle size={15} />
            <span>مُلَاحَظَاتُ المُرَاجَعَةِ ({toArabicDigits(GHAREEB_TRANSCRIPT.reviewNotes.length)})</span>
          </button>
        </div>
      </div>

      {/* Collapsible Audit & Quran Verification Notes */}
      {showReviewPanel && (
        <section className="ghareeb-review-panel" aria-label="سجل المراجعة السمعية وتوثيق المصحف">
          <div className="review-panel-head">
            <strong>توثيق المصدر القرآني وملاحظات المراجعة السمعية المستقلة:</strong>
            <span>
              المصدر المرجعي: {GHAREEB_TRANSCRIPT.metadata.quranReferenceEdition} • مواضع «غير واضح»: {toArabicDigits(GHAREEB_TRANSCRIPT.metadata.unclearCount)}
            </span>
          </div>
          <div className="review-notes-list">
            {GHAREEB_TRANSCRIPT.reviewNotes.map((rv) => {
              const targetSeg = GHAREEB_SEGMENTS.find((s) => s.id === rv.segmentId);
              return (
                <div key={rv.segmentId} className="review-note-card">
                  <div className="review-note-top">
                    <span className="review-note-ref">{rv.quranRef}</span>
                    <button
                      type="button"
                      className="review-jump-btn"
                      onClick={() => targetSeg && handleSeekToSegment(targetSeg, true)}
                    >
                      انتقل للتوقيت {formatGhareebTimestamp(rv.startSec)}
                    </button>
                  </div>
                  {rv.uthmaniText && (
                    <p className="review-uthmani-box">
                      <strong>النص القرآني الموثّق:</strong> ﴿{rv.uthmaniText}﴾
                    </p>
                  )}
                  <p className="review-note-desc">{rv.note}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <div className="ghareeb-filter-bar">
        <div className="ghareeb-cat-pills" role="tablist" aria-label="تصنيف الفقرات">
          <Filter size={14} className="filter-icon-muted" />
          {(['all', 'quran', 'dua', 'speech'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              id={`btn-ghareeb-cat-${cat}`}
              className={`ghareeb-cat-btn ${CATEGORY_META[cat].pillClass} ${filterCat === cat ? 'is-active' : ''}`}
              onClick={() => setFilterCat(cat)}
            >
              {CATEGORY_META[cat].labelAr}
            </button>
          ))}
        </div>

        <div className="ghareeb-search-box">
          <Search size={14} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في الآيات أو الأدعية المسموعة..."
            aria-label="بحث في تفريغ رقية الغريب الموصلي"
          />
        </div>
      </div>

      {/* Synchronized Segments Scroll Stage */}
      <div className="ghareeb-segments-scroll" id="ghareeb-segments-list">
        {filteredSegments.map((seg) => {
          const isCurrent = activeSegment?.id === seg.id;
          const segProgress =
            isCurrent && seg.endSec > seg.startSec
              ? Math.max(0, Math.min(1, (currentTimeSec - seg.startSec) / (seg.endSec - seg.startSec)))
              : 0;
          const words = seg.spokenText.split(/\s+/).filter(Boolean);
          const activeWordIdx = isCurrent
            ? Math.min(words.length - 1, Math.floor(segProgress * words.length))
            : -1;

          return (
            <article
              key={seg.id}
              id={`ghareeb-seg-${seg.id}`}
              ref={(node) => {
                if (node) segNodeMapRef.current.set(seg.id, node);
                else segNodeMapRef.current.delete(seg.id);
              }}
              className={`ghareeb-seg-card cat-${seg.category} ${isCurrent ? 'is-playing-now' : ''}`}
              onClick={() => handleSeekToSegment(seg, true)}
            >
              <div className="ghareeb-seg-header">
                <div className="ghareeb-seg-badges">
                  <span className="ghareeb-seg-num">#{toArabicDigits(seg.index)}</span>
                  <span className={`ghareeb-cat-tag tag-${seg.category}`}>
                    {CATEGORY_META[seg.category].labelAr}
                  </span>
                  {seg.quranRef && (
                    <span className="ghareeb-quran-ref-tag">{seg.quranRef.label}</span>
                  )}
                </div>

                <span className="ghareeb-seg-time">
                  {formatGhareebTimestamp(seg.startSec)} – {formatGhareebTimestamp(seg.endSec)}
                </span>
              </div>

              <p className="ghareeb-seg-spoken-text">
                {words.map((w, wi) => (
                  <React.Fragment key={wi}>
                    <span
                      className={
                        isCurrent
                          ? wi === activeWordIdx
                            ? 'gm-word is-current-word'
                            : wi < activeWordIdx
                            ? 'gm-word is-passed-word'
                            : 'gm-word'
                          : 'gm-word'
                      }
                    >
                      {w}
                    </span>{' '}
                  </React.Fragment>
                ))}
              </p>

              {/* If audible recitation differed slightly from Uthmani Mushaf, display authentic Quran reference SEPARATELY */}
              {seg.reviewNote && seg.quranRef && (
                <div
                  className="ghareeb-seg-audit-split"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="audit-uthmani-row">
                    <strong>النص القرآني الموثّق ({seg.quranRef.surahName} — آية {toArabicDigits(seg.quranRef.ayahStart)}):</strong>
                    <span>﴿{seg.quranRef.uthmaniText}﴾</span>
                  </div>
                  <div className="audit-note-row">
                    <AlertCircle size={13} />
                    <span>{seg.reviewNote}</span>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Persistent Audio Player Bar */}
      <div className="ghareeb-player-bar">
        <div
          className="ghareeb-timeline-track"
          onClick={(e) => {
            if (!audioRef.current || durationSec <= 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            // RTL progress bar: right edge is 0%, left edge is 100%
            const clickRatio = Math.max(0, Math.min(1, (rect.right - e.clientX) / rect.width));
            const nextT = clickRatio * durationSec;
            audioRef.current.currentTime = nextT;
            setCurrentTimeSec(nextT);
          }}
        >
          <div className="ghareeb-timeline-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="ghareeb-player-controls">
          <div className="ghareeb-player-btns">
            <button
              type="button"
              className="ghareeb-ctrl-btn"
              onClick={() => handleSkipSegment(-1)}
              title="الفقرة السابقة"
              aria-label="الفقرة السابقة"
            >
              <SkipForward size={17} />
            </button>

            <button
              type="button"
              id="btn-ghareeb-play-toggle"
              className="ghareeb-play-main-btn"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التسجيل الأصلي'}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>

            <button
              type="button"
              className="ghareeb-ctrl-btn"
              onClick={() => handleSkipSegment(1)}
              title="الفقرة التالية"
              aria-label="الفقرة التالية"
            >
              <SkipBack size={17} />
            </button>

            <button
              type="button"
              id="btn-ghareeb-speed"
              className="ghareeb-speed-pill"
              onClick={handleCycleSpeed}
              title="سرعة التشغيل للمراجعة والاستماع"
            >
              {playbackRate}x
            </button>
          </div>

          <div className="ghareeb-player-info">
            <Volume2 size={14} className="gold-icon" />
            <span className="ghareeb-now-label">
              {activeSegment
                ? activeSegment.quranRef?.label || CATEGORY_META[activeSegment.category].labelAr
                : 'اضغط على أي فقرة أو زر التشغيل للاستماع المتزامن'}
            </span>
          </div>

          <div className="ghareeb-time-readout">
            <span>{formatGhareebTimestamp(currentTimeSec)}</span>
            <span> / </span>
            <span>{formatGhareebTimestamp(durationSec)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
