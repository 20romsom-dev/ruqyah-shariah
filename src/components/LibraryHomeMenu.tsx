import React from 'react';
import { BookOpen, Palette, Headphones, Download } from 'lucide-react';
import { LIBRARY_BOOKS, type LibraryBookId } from '../data/libraryCatalog';
import { soundEngine } from '../utils/soundEngine';

interface LibraryHomeMenuProps {
  onSelectBook: (bookId: LibraryBookId) => void;
  onOpenAppearance: () => void;
  listeningEnabled: boolean;
  onToggleListening: () => void;
}

export const LibraryHomeMenu: React.FC<LibraryHomeMenuProps> = ({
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
            اختر السِّفْر المطلوب لتصفّحه ككتاب تفاعلي حقيقي بالتلاوة المتزامنة كلمةً بكلمة والعدادات الذكية
          </p>
        </div>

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
