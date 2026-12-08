import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  ChevronRight,
  ChevronLeft,
  Play,
  Sparkles,
  BookOpen,
  List,
  ExternalLink,
} from 'lucide-react';
import {
  KIDS_ACADEMY_CATEGORIES,
  KIDS_ACADEMY_VIDEOS,
  getYoutubeThumbnail,
  type KidsAcademyCategory,
} from '../data/kidsAcademyData';

interface KidsAcademyViewProps {
  onBack: () => void;
}

export const KidsAcademyView: React.FC<KidsAcademyViewProps> = ({ onBack }) => {
  const [selectedCategory, setSelectedCategory] = useState<KidsAcademyCategory>('الكل');
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | 'open'>('open');
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const onNativeBack = (e: Event) => {
      if (activeVideoIndex !== null) {
        e.preventDefault();
        setActiveVideoIndex(null);
      }
    };
    window.addEventListener('islamnow-android-back', onNativeBack);
    return () => window.removeEventListener('islamnow-android-back', onNativeBack);
  }, [activeVideoIndex]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'الكل') return KIDS_ACADEMY_VIDEOS;
    return KIDS_ACADEMY_VIDEOS.filter((v) => v.category === selectedCategory);
  }, [selectedCategory]);

  const activeVideo =
    activeVideoIndex !== null ? filteredVideos[activeVideoIndex] || null : null;

  const openLessonAt = (idx: number, dir: 'next' | 'prev' | 'open' = 'open') => {
    if (idx < 0 || idx >= filteredVideos.length) return;
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'kids-academy' } }));
    setFlipDirection(dir);
    setActiveVideoIndex(idx);
    setAnimKey((k) => k + 1);
  };

  return (
    <div className="kids-book-screen kids-academy-screen" dir="rtl">
      <div className="kids-book-bg-stars" aria-hidden="true" />

      {/* Topbar */}
      <header className="kids-book-topbar">
        <button
          type="button"
          className="kids-top-btn"
          onClick={() => {
            if (activeVideo) {
              setActiveVideoIndex(null);
            } else {
              onBack();
            }
          }}
        >
          {activeVideo ? <List size={18} /> : <Home size={18} />}
          <span>{activeVideo ? 'القائمة' : 'الرئيسية'}</span>
        </button>

        <div className="kids-top-brand">
          <Sparkles size={16} />
          <span>أكاديمية الأطفال • الصلاة والوضوء والآداب</span>
        </div>

        <span className="kids-count-badge">{KIDS_ACADEMY_VIDEOS.length} درس</span>
      </header>

      {/* PAGE 1: VERTICAL VISUAL LIST OF 30 EDUCATIONAL LESSONS */}
      {!activeVideo ? (
        <main className="academy-list-stage">
          <div className="academy-hero-banner">
            <img
              src="/art/icon-kids-academy.webp"
              alt="أكاديمية الأطفال الإسلامية"
              className="academy-hero-icon"
            />
            <div className="academy-hero-copy">
              <span className="kids-cover-pill">
                <BookOpen size={13} /> تعليم الوضوء والصلاة والآداب بالفيديو
              </span>
              <h1>اختر الدرس التعليمي لطفلك</h1>
              <p>
                ٣٠ درساً مرئياً مختاراً من يوتيوب لتعليم الوضوء والصلاة وأركان الإسلام والأدعية والآداب
                وقصص الأنبياء — اضغط على أي درس لفتحه ومشاهدته مباشرةً.
              </p>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="academy-cat-strip" role="tablist" aria-label="تصنيفات دروس الأطفال">
            {KIDS_ACADEMY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`kids-strip-pill ${selectedCategory === cat ? 'is-active' : ''}`}
                onClick={() => {
                  setSelectedCategory(cat);
                  setActiveVideoIndex(null);
                }}
              >
                <span>{cat}</span>
              </button>
            ))}
          </div>

          {/* Vertical List with Thumbnail Image Beside Every Lesson */}
          <div className="academy-vertical-list">
            {filteredVideos.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="academy-list-card"
                onClick={() => openLessonAt(idx, 'open')}
              >
                <div className="academy-thumb-box">
                  <img
                    src={getYoutubeThumbnail(item.youtubeId)}
                    alt={item.title}
                    loading="lazy"
                    className="academy-thumb-img"
                  />
                  <span className="academy-play-badge" aria-hidden="true">
                    <Play size={14} fill="currentColor" />
                  </span>
                </div>

                <div className="academy-card-body">
                  <div className="academy-card-top">
                    <span className="academy-cat-tag">{item.category}</span>
                    <span className="academy-index-num">درس {idx + 1}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.subtitle}</p>
                </div>

                <ChevronLeft size={18} className="academy-card-arrow" />
              </button>
            ))}
          </div>
        </main>
      ) : (
        /* PAGE 2: INTERACTIVE BOOK-STYLE YOUTUBE IFRAME PLAYER WITH NEXT / PREV */
        <main className="kids-open-stage">
          <article
            key={`${activeVideo.id}-${animKey}`}
            className={`kids-book-page flip-${flipDirection}`}
          >
            <div className="kids-page-ornament-top" aria-hidden="true" />

            <div className="kids-page-header">
              <div className="kids-page-badges">
                <span className="kids-page-num-badge">
                  درس {(activeVideoIndex ?? 0) + 1} من {filteredVideos.length}
                </span>
                <span className="kids-page-meta-badge">{activeVideo.category}</span>
              </div>
              <h2 className="kids-page-title">{activeVideo.title}</h2>
              <p className="kids-page-subtitle">{activeVideo.subtitle}</p>
            </div>

            {/* Responsive 16:9 YouTube Iframe Player */}
            <div className="academy-iframe-frame">
              <iframe
                key={activeVideo.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?rel=0&modestbranding=1&playsinline=1`}
                title={activeVideo.title}
                className="academy-yt-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>

            {/* Summary & Fallback External Link */}
            <div className="kids-lesson-card">
              <div className="kids-lesson-head">
                <Sparkles size={16} />
                <h3>ملخّص الدرس للطفل</h3>
              </div>
              <p>{activeVideo.summary}</p>
            </div>

            <div className="academy-yt-fallback-row">
              <a
                href={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="academy-yt-link"
              >
                <ExternalLink size={14} />
                <span>فتح الفيديو على يوتيوب مباشرةً</span>
              </a>
            </div>
          </article>

          {/* Next / Previous Motion Pager */}
          <footer className="kids-book-pager">
            <button
              type="button"
              className="kids-pager-btn is-prev"
              onClick={() => {
                if ((activeVideoIndex ?? 0) > 0) {
                  openLessonAt((activeVideoIndex ?? 0) - 1, 'prev');
                } else {
                  setActiveVideoIndex(null);
                }
              }}
            >
              <ChevronRight size={20} />
              <span>{(activeVideoIndex ?? 0) === 0 ? 'العودة للقائمة' : 'الدرس السابق'}</span>
            </button>

            <span className="kids-count-badge">
              {(activeVideoIndex ?? 0) + 1} / {filteredVideos.length}
            </span>

            <button
              type="button"
              className="kids-pager-btn is-next"
              onClick={() => openLessonAt((activeVideoIndex ?? 0) + 1, 'next')}
              disabled={(activeVideoIndex ?? 0) >= filteredVideos.length - 1}
            >
              <span>الدرس التالي</span>
              <ChevronLeft size={20} />
            </button>
          </footer>
        </main>
      )}
    </div>
  );
};
