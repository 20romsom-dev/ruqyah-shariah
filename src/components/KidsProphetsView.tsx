import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Play,
  Sparkles,
  BookOpen,
  List,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import {
  KIDS_PROPHETS_STORIES,
  getProphetThumbnail,
} from '../data/kidsProphetsData';

interface KidsProphetsViewProps {
  onBackToFolder: () => void;
}

export const KidsProphetsView: React.FC<KidsProphetsViewProps> = ({ onBackToFolder }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | 'open'>('open');
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const onNativeBack = (e: Event) => {
      if (activeIndex !== null) {
        e.preventDefault();
        setActiveIndex(null);
      }
    };
    window.addEventListener('islamnow-android-back', onNativeBack);
    return () => window.removeEventListener('islamnow-android-back', onNativeBack);
  }, [activeIndex]);

  const activeStory = activeIndex !== null ? KIDS_PROPHETS_STORIES[activeIndex] || null : null;

  const openStoryAt = (idx: number, dir: 'next' | 'prev' | 'open' = 'open') => {
    if (idx < 0 || idx >= KIDS_PROPHETS_STORIES.length) return;
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'kids-prophets' } }));
    setFlipDirection(dir);
    setActiveIndex(idx);
    setAnimKey((k) => k + 1);
  };

  return (
    <div className="kids-book-screen" dir="rtl">
      <div className="kids-book-bg-stars" aria-hidden="true" />

      {/* Topbar */}
      <header className="kids-book-topbar">
        <button
          type="button"
          className="kids-top-btn"
          onClick={() => {
            if (activeStory) {
              setActiveIndex(null);
            } else {
              onBackToFolder();
            }
          }}
        >
          {activeStory ? <List size={18} /> : <FolderOpen size={18} />}
          <span>{activeStory ? 'قائمة القصص' : 'عالم الطفل'}</span>
        </button>

        <div className="kids-top-brand">
          <Sparkles size={16} />
          <span>قصص الأنبياء للأطفال</span>
        </div>

        <span className="kids-count-badge">{KIDS_PROPHETS_STORIES.length} قصة</span>
      </header>

      {/* PAGE 1: VISUAL LIST OF PROPHETS STORIES TO JUMP DIRECTLY */}
      {!activeStory ? (
        <main className="academy-list-stage">
          <div className="academy-hero-banner">
            <img
              src="/art/icon-prophets-stories.webp"
              alt="قصص الأنبياء للأطفال"
              className="academy-hero-icon"
            />
            <div className="academy-hero-copy">
              <span className="kids-cover-pill">
                <BookOpen size={13} /> قصص الأنبياء والسيرة النبوية بالكرتون
              </span>
              <h1>اختر قصة النبي لمشاهدتها مباشرةً</h1>
              <p>
                مجموعة مختارة من أجمل قصص الأنبياء للأطفال — اختر القصة من القائمة لتفتح في صفحة
                تفاعلية مع أزرار التالي والسابق وملخص العبرة.
              </p>
            </div>
          </div>

          <div className="academy-vertical-list">
            {KIDS_PROPHETS_STORIES.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                className="academy-list-card"
                onClick={() => openStoryAt(idx, 'open')}
              >
                <div className="academy-thumb-box">
                  <img
                    src={getProphetThumbnail(story.youtubeId)}
                    alt={story.title}
                    loading="lazy"
                    className="academy-thumb-img"
                  />
                  <span className="academy-play-badge" aria-hidden="true">
                    <Play size={14} fill="currentColor" />
                  </span>
                </div>

                <div className="academy-card-body">
                  <div className="academy-card-top">
                    <span className="academy-cat-tag">{story.prophetName}</span>
                    <span className="academy-index-num">قصة {idx + 1}</span>
                  </div>
                  <h3>{story.title}</h3>
                  <p>{story.subtitle}</p>
                </div>

                <ChevronLeft size={18} className="academy-card-arrow" />
              </button>
            ))}
          </div>
        </main>
      ) : (
        /* PAGE 2: INTERACTIVE BOOK-STYLE YOUTUBE IFRAME PLAYER + QUICK STRIP + NEXT/PREV */
        <main className="kids-open-stage">
          {/* Quick Horizontal Prophet Strip to jump directly */}
          <div className="kids-surah-strip" role="tablist" aria-label="قائمة قصص الأنبياء">
            {KIDS_PROPHETS_STORIES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                className={`kids-strip-pill ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => openStoryAt(idx, idx >= (activeIndex ?? 0) ? 'next' : 'prev')}
              >
                <span className="kids-strip-num">{idx + 1}</span>
                <span>{st.prophetName}</span>
              </button>
            ))}
          </div>

          <article
            key={`${activeStory.id}-${animKey}`}
            className={`kids-book-page flip-${flipDirection}`}
          >
            <div className="kids-page-ornament-top" aria-hidden="true" />

            <div className="kids-page-header">
              <div className="kids-page-badges">
                <span className="kids-page-num-badge">
                  قصة {(activeIndex ?? 0) + 1} من {KIDS_PROPHETS_STORIES.length}
                </span>
                <span className="kids-page-meta-badge">{activeStory.prophetName}</span>
              </div>
              <h2 className="kids-page-title">{activeStory.title}</h2>
              <p className="kids-page-subtitle">{activeStory.subtitle}</p>
            </div>

            <div className="academy-iframe-frame">
              <iframe
                key={activeStory.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${activeStory.youtubeId}?rel=0&modestbranding=1&playsinline=1`}
                title={activeStory.title}
                className="academy-yt-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>

            <div className="kids-lesson-card">
              <div className="kids-lesson-head">
                <Sparkles size={16} />
                <h3>ماذا نتعلّم من هذه القصة؟</h3>
              </div>
              <p>{activeStory.moral}</p>
            </div>

            <div className="academy-yt-fallback-row">
              <a
                href={`https://www.youtube.com/watch?v=${activeStory.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="academy-yt-link"
              >
                <ExternalLink size={14} />
                <span>فتح القصة على يوتيوب مباشرةً</span>
              </a>
            </div>
          </article>

          <footer className="kids-book-pager">
            <button
              type="button"
              className="kids-pager-btn is-prev"
              onClick={() => {
                if ((activeIndex ?? 0) > 0) {
                  openStoryAt((activeIndex ?? 0) - 1, 'prev');
                } else {
                  setActiveIndex(null);
                }
              }}
            >
              <ChevronRight size={20} />
              <span>{(activeIndex ?? 0) === 0 ? 'القائمة' : 'القصة السابقة'}</span>
            </button>

            <span className="kids-count-badge">
              {(activeIndex ?? 0) + 1} / {KIDS_PROPHETS_STORIES.length}
            </span>

            <button
              type="button"
              className="kids-pager-btn is-next"
              onClick={() => openStoryAt((activeIndex ?? 0) + 1, 'next')}
              disabled={(activeIndex ?? 0) >= KIDS_PROPHETS_STORIES.length - 1}
            >
              <span>القصة التالية</span>
              <ChevronLeft size={20} />
            </button>
          </footer>
        </main>
      )}
    </div>
  );
};
