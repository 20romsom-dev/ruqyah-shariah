import React from 'react';
import { BookOpen, Palette, Headphones, Download, Sparkles } from 'lucide-react';
import { LIBRARY_BOOKS, type LibraryBookId } from '../data/libraryCatalog';
import { soundEngine } from '../utils/soundEngine';

interface LibraryHomeMenuProps {
  onOpenHolyQuran: () => void;
  onSelectBook: (bookId: LibraryBookId) => void;
  onOpenAppearance: () => void;
  listeningEnabled: boolean;
  onToggleListening: () => void;
}

export const LibraryHomeMenu: React.FC<LibraryHomeMenuProps> = ({
  onOpenHolyQuran,
  onSelectBook,
  onOpenAppearance,
  listeningEnabled,
  onToggleListening,
}) => {
  return (
    <div className="sanctuary-home-menu" dir="rtl">
      <header className="home-menu-topbar">
        <div className="home-brand-pill">
          <span className="home-brand-star">۞</span>
          <span>الشِّفَاءُ وَالحِصْنُ المَنِيعُ</span>
        </div>

        <div className="home-menu-actions">
          <button
            type="button"
            id="btn-home-listening"
            className={`topbar-btn listening-master-toggle ${listeningEnabled ? 'is-enabled' : 'is-disabled'}`}
            onClick={() => {
              soundEngine.playCounterTap();
              onToggleListening();
            }}
          >
            <Headphones size={14} />
            <span>{listeningEnabled ? 'الصَّوْت: مُفَعَّل' : 'الصَّوْت: مُعَطَّل'}</span>
          </button>

          <button
            type="button"
            id="btn-home-appearance"
            className="topbar-btn appearance-trigger-btn"
            onClick={() => {
              soundEngine.playCounterTap();
              onOpenAppearance();
            }}
          >
            <Palette size={14} />
            <span>المَظْهَر</span>
          </button>

          <a
            href="/downloads/Ruqyah-Shariah-Book.apk"
            download="Ruqyah-Shariah-Book.apk"
            className="topbar-btn install-pill-btn desktop-only-control"
          >
            <Download size={14} />
            <span>APK</span>
          </a>
        </div>
      </header>

      <div className="home-menu-scroll-stage">
        <div className="home-hero-heading">
          <span className="home-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
          <h1 className="home-main-title">مَكْتَبَةُ الشِّفَاءِ وَالحِصْنِ المَنِيعِ</h1>
          <p className="home-main-subtitle">
            المصحف الشريف المرتّل كاملاً وكتب الرقية الشرعية والأذكار اليومية بالتقليب ثلاثي الأبعاد والتلاوة المتزامنة
          </p>
        </div>

        {/* DEDICATED SACRED ROYAL TAB: THE COMPLETE HOLY QURAN (604 PAGES) */}
        <div className="holy-quran-hero-wrapper">
          <button
            type="button"
            id="btn-open-holy-quran-tab"
            className="holy-quran-supreme-card"
            onClick={() => {
              soundEngine.playPageFlip('next', true);
              onOpenHolyQuran();
            }}
          >
            <div className="holy-quran-icon-frame">
              <img
                src="/art/icon-holy-quran.webp"
                alt="القرآن الكريم الكامل"
                className="library-ai-icon"
                draggable={false}
              />
              <span className="library-icon-ring" aria-hidden="true" />
            </div>

            <div className="holy-quran-card-body">
              <div className="holy-quran-badges-row">
                <span className="supreme-gold-badge">
                  <Sparkles size={12} /> المُصْحَفُ الشَّرِيفُ الكَامِلُ • ٦٠٤ صَفَحَاتٍ
                </span>
                <span className="supreme-sub-badge">٣٠ جُزْءاً • ٦٠ حِزْباً • ١١٤ سُورَةً</span>
              </div>

              <h2 className="holy-quran-card-title">القُرْآنُ الكَرِيمُ المُرَتَّلُ وَالمُجَوَّدُ</h2>

              <p className="holy-quran-card-desc">
                كتابُ اللهِ كاملاً بالرسم العثماني وألوان أحكام التلاوة والتجويد، متزامن كلمةً بكلمة بأصوات ١٤ قارئاً، مع تكرار الآية أو السورة، والبحث الفوري بالإكمال التلقائي، وتحميل المصحف كاملاً للاستماع بدون إنترنت.
              </p>

              <span className="holy-quran-open-cta">
                <BookOpen size={15} />
                <span>افْتَحِ المُصْحَفَ الشَّرِيفَ الكَامِلَ</span>
              </span>
            </div>
          </button>
        </div>

        {/* 4 RUQYAH & ADHKAR BOOKS GRID */}
        <div className="library-cards-grid">
          {LIBRARY_BOOKS.map((book) => (
            <button
              key={book.id}
              type="button"
              id={`btn-book-card-${book.id}`}
              className="library-book-card"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onSelectBook(book.id);
              }}
            >
              <div className="library-icon-frame">
                <img
                  src={book.iconImage}
                  alt={book.cardTitle}
                  className="library-ai-icon"
                  draggable={false}
                />
                <span className="library-icon-ring" aria-hidden="true" />
              </div>

              <div className="library-card-content">
                <span className="library-card-badge">{book.cardBadge}</span>
                <h2 className="library-card-title">{book.cardTitle}</h2>
                <p className="library-card-desc">{book.cardSubtitle}</p>
                <span className="library-open-cta">
                  <BookOpen size={14} />
                  <span>افْتَحِ السِّفْرَ الآنَ</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
