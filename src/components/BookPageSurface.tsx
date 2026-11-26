import React from 'react';
import { BookOpen, RotateCcw, Sparkles, Download } from 'lucide-react';
import type { BookPageData } from '../utils/bookPaginator';
import type { LibraryBookDefinition } from '../data/libraryCatalog';
import { toArabicDigits } from '../utils/arabicNumerals';
import { SliceRenderer } from './SliceRenderer';

interface BookPageSurfaceProps {
  bookMeta: LibraryBookDefinition;
  kind: 'front_cover' | 'back_cover' | 'inner';
  side?: 'single' | 'right' | 'left';
  pageData?: BookPageData;
  totalPages: number;
  counters: Record<string, number>;
  listeningEnabled: boolean;
  activeUnitDomId: string | null;
  onClickPlayUnit?: (unitDomId: string) => void;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
  onOpenBook?: () => void;
  onRestartBook?: () => void;
  onOpenToc?: () => void;
  apkAvailable?: boolean;
}

export const BookPageSurface: React.FC<BookPageSurfaceProps> = React.memo(
  ({
    bookMeta,
    kind,
    side = 'single',
    pageData,
    totalPages,
    counters,
    listeningEnabled,
    activeUnitDomId,
    onClickPlayUnit,
    onDecrementCounter,
    onResetCounter,
    onOpenBook,
    onRestartBook,
    onOpenToc,
    apkAvailable,
  }) => {
    if (kind === 'front_cover') {
      return (
        <div className={`book-cover-surface front-cover-surface side-${side}`}>
          <img
            src={bookMeta.coverImage}
            alt={bookMeta.coverMainTitle}
            className="cover-bg-img"
            draggable={false}
          />
          <div className="cover-overlay-gradient" />

          <div className="cover-content-frame">
            <div className="cover-top-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>

            <div className="cover-center-medallion">
              <span className="cover-kicker">{bookMeta.coverKicker}</span>
              <h1 className="cover-main-title">{bookMeta.coverMainTitle}</h1>
              <p className="cover-subtitle">{bookMeta.coverSubtitle}</p>
            </div>

            <div className="cover-bottom-actions" onPointerDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                id="btn-open-book-cover"
                className="cover-open-btn"
                onClick={onOpenBook}
              >
                <BookOpen size={18} />
                <span>افْتَحِ الكِتَابَ</span>
              </button>
              {apkAvailable && (
                <a
                  href="/downloads/Ruqyah-Shariah-Book.apk"
                  download="Ruqyah-Shariah-Book.apk"
                  id="btn-download-apk-cover"
                  className="cover-apk-link"
                >
                  <Download size={14} />
                  <span>تَحْمِيلُ تَطْبِيقِ الأَنْدْرُويْد (APK)</span>
                </a>
              )}
              <div className="cover-swipe-hint">
                <span>
                  {listeningEnabled
                    ? '⟵ اسحب لليمين لتقليب الصفحات أو اضغط استماع بالأسفل'
                    : '⟵ اسحب لليمين أو اليسار لتقليب صفحات الكتاب'}
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (kind === 'back_cover') {
      return (
        <div className={`book-cover-surface back-cover-surface side-${side}`}>
          <img
            src={bookMeta.backCoverImage}
            alt={`الغلاف الخلفي — ${bookMeta.coverMainTitle}`}
            className="cover-bg-img"
            draggable={false}
          />
          <div className="cover-overlay-gradient back-overlay" />

          <div className="cover-content-frame back-cover-frame">
            <div className="back-cover-quote-box">
              <Sparkles size={20} className="gold-sparkle" />
              <p className="back-cover-ayah">
                ﴿فَاللَّهُ خَيْرٌ حَافِظًا وَهُوَ أَرْحَمُ الرَّاحِمِينَ﴾
              </p>
              <p className="back-cover-dedication">
                حِصْنٌ وَشِفَاءٌ لِكُلِّ مَنْ قَرَأَ هَذِهِ الآيَاتِ وَالأَدْعِيَةَ أَوِ اسْتَمَعَ
                إِلَيْهَا بِيَقِينٍ وَإِخْلَاصٍ؛ تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ صَالِحَ الأَعْمَالِ.
              </p>
              <div className="back-cover-meta">
                عَدَدُ صَفَحَاتِ الكِتَابِ: {toArabicDigits(totalPages)} صَفْحَةً مُتَوَازِنَةً
              </div>
            </div>

            <div className="cover-bottom-actions" onPointerDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                id="btn-restart-book"
                className="cover-open-btn"
                onClick={onRestartBook}
              >
                <RotateCcw size={17} />
                <span>العَوْدَةُ إِلَى أَوَّلِ الكِتَابِ</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!pageData) {
      return <div className={`book-paper-page side-${side}`} />;
    }

    const chapterInfo =
      bookMeta.chapters.find((c) => c.number === pageData.chapterNumber) || bookMeta.chapters[0];

    return (
      <article
        className={`book-paper-page side-${side} ${pageData.isPlatePage ? 'is-plate-page' : ''}`}
        aria-label={`صفحة ${pageData.pageNumber}`}
      >
        <span className="corner-arabesque tl" aria-hidden="true" />
        <span className="corner-arabesque tr" aria-hidden="true" />
        <span className="corner-arabesque bl" aria-hidden="true" />
        <span className="corner-arabesque br" aria-hidden="true" />

        <header className="page-running-header">
          <button
            type="button"
            className="running-chapter-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenToc?.();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title="فتح فهرس الأبواب والسور"
          >
            <span className="running-ornament">۞</span>
            <span>
              {chapterInfo.label}: {chapterInfo.shortTitle}
            </span>
          </button>
          <span className="running-book-title">{bookMeta.runningTitle}</span>
        </header>

        <div className="page-inner-body">
          {pageData.slices.map((slice) => (
            <SliceRenderer
              key={slice.key}
              slice={slice}
              totalPages={totalPages}
              counters={counters}
              listeningEnabled={listeningEnabled}
              activeUnitDomId={activeUnitDomId}
              onClickPlayUnit={onClickPlayUnit}
              onDecrementCounter={onDecrementCounter}
              onResetCounter={onResetCounter}
            />
          ))}
        </div>

        <footer className="page-running-footer">
          <span className="footer-flourish">─── ✦ </span>
          <span className="page-number-medallion">{toArabicDigits(pageData.pageNumber)}</span>
          <span className="footer-flourish"> ✦ ───</span>
        </footer>
      </article>
    );
  }
);
