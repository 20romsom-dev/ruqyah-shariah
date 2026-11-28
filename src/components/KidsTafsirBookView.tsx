import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Sparkles,
  Play,
  Star,
  Home,
  List,
  X,
} from 'lucide-react';
import { KIDS_TAFSIR_CHAPTERS } from '../data/kidsTafsirData';

interface KidsTafsirBookViewProps {
  onBack: () => void;
}

export const KidsTafsirBookView: React.FC<KidsTafsirBookViewProps> = ({ onBack }) => {
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | 'open'>('open');
  const [flipAnimKey, setFlipAnimKey] = useState(0);
  const [showIndexDrawer, setShowIndexDrawer] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chapter = KIDS_TAFSIR_CHAPTERS[pageIdx];

  const pauseCurrentVideo = () => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // ignore
      }
    }
  };

  const handleOpenBook = () => {
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'kids-tafsir' } }));
    setFlipDirection('open');
    setFlipAnimKey((k) => k + 1);
    setIsBookOpen(true);
  };

  const goToPage = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= KIDS_TAFSIR_CHAPTERS.length) return;
    pauseCurrentVideo();
    setFlipDirection(nextIndex >= pageIdx ? 'next' : 'prev');
    setPageIdx(nextIndex);
    setFlipAnimKey((k) => k + 1);
    setShowIndexDrawer(false);
  };

  const handleNext = () => {
    if (pageIdx < KIDS_TAFSIR_CHAPTERS.length - 1) {
      goToPage(pageIdx + 1);
    }
  };

  const handlePrev = () => {
    if (pageIdx > 0) {
      goToPage(pageIdx - 1);
    } else {
      pauseCurrentVideo();
      setIsBookOpen(false);
    }
  };

  useEffect(() => {
    const onStopAll = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.source === 'kids-tafsir') return;
      pauseCurrentVideo();
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
      pauseCurrentVideo();
    };
  }, []);

  return (
    <div className="kids-book-screen" dir="rtl">
      <div className="kids-book-bg-stars" aria-hidden="true" />

      {/* Top Navigation Bar */}
      <header className="kids-book-topbar">
        <button
          type="button"
          className="kids-top-btn"
          onClick={() => {
            pauseCurrentVideo();
            onBack();
          }}
        >
          <Home size={18} />
          <span>الرئيسية</span>
        </button>

        <div className="kids-top-brand">
          <Sparkles size={16} />
          <span>إسلاميات الأطفال • تفسير جزء عمّ</span>
        </div>

        {isBookOpen ? (
          <button
            type="button"
            className="kids-top-btn"
            onClick={() => setShowIndexDrawer(true)}
          >
            <List size={18} />
            <span>السور</span>
          </button>
        ) : (
          <span className="kids-count-badge">{KIDS_TAFSIR_CHAPTERS.length} سورة</span>
        )}
      </header>

      {/* COVER STATE — Animated Closed Islamic Storybook */}
      {!isBookOpen ? (
        <main className="kids-cover-stage">
          <div className="kids-cover-book-3d">
            <div className="kids-book-spine" aria-hidden="true" />
            <div className="kids-cover-card">
              <div className="kids-cover-art-wrap">
                <img
                  src="/art/cover-kids-tafsir.webp"
                  alt="غلاف كتاب إسلاميات الأطفال وتفسير جزء عمّ"
                  className="kids-cover-img"
                />
                <span className="kids-cover-shimmer" aria-hidden="true" />
              </div>

              <div className="kids-cover-info">
                <span className="kids-cover-pill">
                  <Star size={14} fill="currentColor" />
                  قناة إسلاميات الأطفال • كتاب فيديو تفاعلي
                </span>
                <h1>تفسير جزء عمّ وقصار السور للأطفال</h1>
                <p>
                  كتاب مصوّر بتأثيرات موشن جرافيك — افتح الكتاب وقلّب الصفحات لتشاهد فيديو تفسير كل سورة
                  مع ملخّص بسيط وشيّق مدمج بالكامل داخل التطبيق.
                </p>

                <button
                  type="button"
                  id="kids-open-book-btn"
                  className="kids-open-book-btn"
                  onClick={handleOpenBook}
                >
                  <BookOpen size={20} />
                  <span>افتح كتاب التفسير ({KIDS_TAFSIR_CHAPTERS.length} فيديو)</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* OPEN BOOK STATE — Page-Turning Video Storybook */
        <main className="kids-open-stage">
          {/* Quick Surah Horizontal Strip */}
          <div className="kids-surah-strip" role="tablist" aria-label="سور تفسير الأطفال">
            {KIDS_TAFSIR_CHAPTERS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === pageIdx}
                className={`kids-strip-pill ${idx === pageIdx ? 'is-active' : ''}`}
                onClick={() => goToPage(idx)}
              >
                <span className="kids-strip-num">{idx + 1}</span>
                <span>{item.title.replace('تفسير ', '')}</span>
              </button>
            ))}
          </div>

          {/* 3D Animated Flipping Book Page */}
          <article
            key={`${chapter.id}-${flipAnimKey}`}
            className={`kids-book-page flip-${flipDirection}`}
            style={{ '--chapter-accent': chapter.accentColor } as React.CSSProperties}
          >
            <div className="kids-page-ornament-top" aria-hidden="true" />

            <div className="kids-page-header">
              <div className="kids-page-badges">
                <span className="kids-page-num-badge">
                  صفحة {pageIdx + 1} من {KIDS_TAFSIR_CHAPTERS.length}
                </span>
                <span className="kids-page-meta-badge">
                  {chapter.revelation} • {chapter.ayahCount} آيات
                </span>
              </div>
              <h2 className="kids-page-title">{chapter.title}</h2>
              <p className="kids-page-subtitle">{chapter.subtitle}</p>
            </div>

            {/* Bundled Offline Video Player inside Book Frame */}
            <div className="kids-video-frame">
              <video
                ref={videoRef}
                key={chapter.videoUrl}
                src={chapter.videoUrl}
                poster={chapter.posterUrl}
                controls
                playsInline
                preload="metadata"
                className="kids-video-player"
                onPlay={() => {
                  window.dispatchEvent(
                    new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'kids-tafsir' } })
                  );
                }}
              />
              <div className="kids-video-ribbon">
                <Play size={12} fill="currentColor" />
                <span>فيديو مدمج يعمل مباشرةً من التطبيق</span>
              </div>
            </div>

            {/* Child-Friendly Moral & Summary Card */}
            <div className="kids-lesson-card">
              <div className="kids-lesson-head">
                <Sparkles size={16} />
                <h3>{chapter.lessonTitle}</h3>
              </div>
              <p>{chapter.lessonText}</p>
            </div>
          </article>

          {/* Page Flip Navigation Footer */}
          <footer className="kids-book-pager">
            <button
              type="button"
              className="kids-pager-btn is-prev"
              onClick={handlePrev}
            >
              <ChevronRight size={20} />
              <span>{pageIdx === 0 ? 'الغلاف' : 'السورة السابقة'}</span>
            </button>

            <div className="kids-pager-dots" aria-hidden="true">
              {KIDS_TAFSIR_CHAPTERS.map((c, idx) => (
                <span
                  key={c.id}
                  className={`kids-dot ${idx === pageIdx ? 'is-current' : ''}`}
                  onClick={() => goToPage(idx)}
                />
              ))}
            </div>

            <button
              type="button"
              className="kids-pager-btn is-next"
              onClick={handleNext}
              disabled={pageIdx >= KIDS_TAFSIR_CHAPTERS.length - 1}
            >
              <span>السورة التالية</span>
              <ChevronLeft size={20} />
            </button>
          </footer>
        </main>
      )}

      {/* Surah Index Drawer */}
      {showIndexDrawer && (
        <div className="kids-drawer-backdrop" onClick={() => setShowIndexDrawer(false)}>
          <div className="kids-drawer-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="kids-drawer-head">
              <h3>فهرس كتاب تفسير جزء عمّ للأطفال</h3>
              <button
                type="button"
                className="kids-drawer-close"
                onClick={() => setShowIndexDrawer(false)}
                aria-label="إغلاق الفهرس"
              >
                <X size={20} />
              </button>
            </div>
            <div className="kids-drawer-list">
              {KIDS_TAFSIR_CHAPTERS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`kids-drawer-item ${idx === pageIdx ? 'is-active' : ''}`}
                  onClick={() => goToPage(idx)}
                >
                  <img src={item.posterUrl} alt={item.title} className="kids-drawer-thumb" />
                  <div className="kids-drawer-meta">
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </div>
                  <span className="kids-drawer-num">{idx + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
