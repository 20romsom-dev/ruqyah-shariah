import React, { useMemo } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { MushafPageModel, MushafAyahEntry } from '../utils/mushafTypes';
import { computeWordCumulativeFractions } from '../utils/recitationQueue';
import { TajweedWordContent } from '../utils/tajweedParser';
import { toArabicDigits } from '../utils/arabicNumerals';

interface MushafPageSurfaceProps {
  kind: 'front_cover' | 'back_cover' | 'inner';
  side?: 'single' | 'right' | 'left';
  pageModel?: MushafPageModel;
  tajweedColors: boolean;
  activeUnitDomId: string | null;
  onSelectAyahToPlay: (ayah: MushafAyahEntry, isBismillah?: boolean) => void;
  onOpenNavigator: () => void;
  onOpenBook?: () => void;
  onRestartBook?: () => void;
}

interface AyahWordsSpanProps {
  unitDomId: string;
  text: string;
  ayahNumber: number;
  sajda: boolean;
  isActive: boolean;
  tajweedColors: boolean;
  onClick: () => void;
}

const MushafAyahSpan: React.FC<AyahWordsSpanProps> = React.memo(
  ({ unitDomId, text, ayahNumber, sajda, isActive, tajweedColors, onClick }) => {
    const { words, endFracs } = useMemo(() => computeWordCumulativeFractions(text), [text]);

    return (
      <span
        id={unitDomId}
        className={`mushaf-ayah-unit sync-unit-block ${isActive ? 'is-sync-active' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        title="اضغط للاستماع لهذه الآية أو تكرارها"
      >
        {words.map((w, idx) => (
          <React.Fragment key={idx}>
            <span
              className="sync-w"
              data-ef={endFracs[idx].toFixed(4)}
            >
              <TajweedWordContent word={w} enabled={tajweedColors} />
            </span>{' '}
          </React.Fragment>
        ))}
        <span className="mushaf-ayah-end-marker">
          {sajda ? '۩ ' : ''}﴿{toArabicDigits(ayahNumber)}﴾
        </span>{' '}
      </span>
    );
  }
);

const MushafBismillahBanner: React.FC<{
  unitDomId: string;
  isActive: boolean;
  tajweedColors: boolean;
  onClick: () => void;
}> = React.memo(({ unitDomId, isActive, tajweedColors, onClick }) => {
  const bText = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  const { words, endFracs } = useMemo(() => computeWordCumulativeFractions(bText), []);

  return (
    <div
      id={unitDomId}
      className={`mushaf-bismillah-line sync-unit-block ${isActive ? 'is-sync-active' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {words.map((w, idx) => (
        <React.Fragment key={idx}>
          <span className="sync-w" data-ef={endFracs[idx].toFixed(4)}>
            <TajweedWordContent word={w} enabled={tajweedColors} />
          </span>{' '}
        </React.Fragment>
      ))}
    </div>
  );
});

export const MushafPageSurface: React.FC<MushafPageSurfaceProps> = React.memo(
  ({
    kind,
    side = 'single',
    pageModel,
    tajweedColors,
    activeUnitDomId,
    onSelectAyahToPlay,
    onOpenNavigator,
    onOpenBook,
    onRestartBook,
  }) => {
    if (kind === 'front_cover') {
      return (
        <div className={`book-cover-surface front-cover-surface side-${side}`}>
          <img
            src="/art/cover-holy-quran.webp"
            alt="المصحف الشريف المرتل الكامل"
            className="cover-bg-img"
            draggable={false}
          />
          <div className="cover-overlay-gradient" />

          <div className="cover-content-frame">
            <div className="cover-top-bismillah">
              ﴿إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ﴾
            </div>

            <div className="cover-center-medallion">
              <span className="cover-kicker">✦ الرَّسْمُ العُثْمَانِيُّ الكَامِلُ • ٦٠٤ صَفَحَاتٍ ✦</span>
              <h1 className="cover-main-title">القُرْآنُ الكَرِيمُ</h1>
              <p className="cover-subtitle">
                المصحف الشريف كاملاً (١١٤ سورة • ٣٠ جزءاً • ٦٠ حزباً) بأحكام التجويد الملونة والتلاوة المتزامنة لـ ١٤ قارئاً مع التحميل للاستماع دون إنترنت
              </p>
            </div>

            <div className="cover-bottom-actions" onPointerDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                id="btn-open-mushaf-cover"
                className="cover-open-btn"
                onClick={onOpenBook}
              >
                <BookOpen size={18} />
                <span>افْتَحِ المُصْحَفَ الشَّرِيفَ</span>
              </button>
              <div className="cover-swipe-hint">
                <span>⟵ اسحب لليمين لتقليب صفحات المصحف أو اضغط على أي آية للاستماع</span>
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
            src="/art/cover-holy-quran.webp"
            alt="ختام المصحف الشريف"
            className="cover-bg-img"
            draggable={false}
          />
          <div className="cover-overlay-gradient back-overlay" />

          <div className="cover-content-frame back-cover-frame">
            <div className="back-cover-quote-box">
              <Sparkles size={20} className="gold-sparkle" />
              <p className="back-cover-ayah">صَدَقَ اللَّهُ العَظِيمُ</p>
              <p className="back-cover-dedication">
                «اللَّهُمَّ ارْحَمْنِي بِالقُرْآنِ وَاجْعَلْهُ لِي إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً،
                اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نَسِيتُ وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ وَارْزُقْنِي تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ.»
              </p>
              <div className="back-cover-meta">تَمَّ المُصْحَفُ الشَّرِيفُ • ٦٠٤ صَفَحَاتٍ</div>
            </div>

            <div className="cover-bottom-actions" onPointerDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                id="btn-restart-mushaf"
                className="cover-open-btn"
                onClick={onRestartBook}
              >
                <RotateCcw size={17} />
                <span>العَوْدَةُ إِلَى سُورَةِ الفَاتِحَةِ</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!pageModel) {
      return <div className={`book-paper-page side-${side}`} />;
    }

    const isOpeningPages = pageModel.pageNumber === 1 || pageModel.pageNumber === 2;

    return (
      <article
        className={`book-paper-page mushaf-sacred-page side-${side} ${isOpeningPages ? 'is-mushaf-opening-page' : ''}`}
        aria-label={`صفحة المصحف ${pageModel.pageNumber}`}
      >
        <span className="corner-arabesque tl" aria-hidden="true" />
        <span className="corner-arabesque tr" aria-hidden="true" />
        <span className="corner-arabesque bl" aria-hidden="true" />
        <span className="corner-arabesque br" aria-hidden="true" />

        {/* Classical Mushaf Top Header: Juz & Hizb on Right, Surah Name on Left */}
        <header className="page-running-header mushaf-running-header">
          <button
            type="button"
            className="running-chapter-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenNavigator();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title="فهرس الأجزاء والأحزاب والسور"
          >
            <span className="running-ornament">۞</span>
            <span>
              الجُزْءُ {toArabicDigits(pageModel.juz)} • الحِزْبُ {toArabicDigits(pageModel.hizb)}
            </span>
          </button>

          <button
            type="button"
            className="running-chapter-btn mushaf-surah-top-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenNavigator();
            }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span>{pageModel.primarySurahName}</span>
          </button>
        </header>

        {/* Sacred Ornate Gilded Mushaf Frame */}
        <div
          className="mushaf-inner-scroll-frame"
          onPointerDown={(e) => {
            // Allow vertical text scrolling only if a dense Mushaf page overflows on very small screens
            const el = e.currentTarget;
            if (el.scrollHeight > el.clientHeight + 6) {
              // Do not block horizontal swipe unless user drags vertically
            }
          }}
        >
          <div className="mushaf-ayat-flow">
            {pageModel.ayahs.map((ayah) => {
              const unitId = `mushaf_${ayah.surahNumber}_${ayah.ayahNumber}`;
              const bismUnitId = `mushaf_bism_${ayah.surahNumber}`;
              const showBism =
                ayah.isSurahStart && ayah.surahNumber !== 1 && ayah.surahNumber !== 9;

              return (
                <React.Fragment key={unitId}>
                  {ayah.isSurahStart && (
                    <div className="mushaf-surah-ornate-header">
                      <div className="mushaf-surah-ornate-inner">
                        <span className="mushaf-surah-meta-side">
                          {ayah.surahRev}
                        </span>
                        <h2 className="mushaf-surah-title-calligraphy">{ayah.surahName}</h2>
                        <span className="mushaf-surah-meta-side">
                          {toArabicDigits(ayah.surahAyahCount)} آيَة
                        </span>
                      </div>
                    </div>
                  )}

                  {showBism && (
                    <MushafBismillahBanner
                      unitDomId={bismUnitId}
                      isActive={activeUnitDomId === bismUnitId}
                      tajweedColors={tajweedColors}
                      onClick={() => onSelectAyahToPlay(ayah, true)}
                    />
                  )}

                  <MushafAyahSpan
                    unitDomId={unitId}
                    text={ayah.text}
                    ayahNumber={ayah.ayahNumber}
                    sajda={ayah.sajda}
                    isActive={activeUnitDomId === unitId}
                    tajweedColors={tajweedColors}
                    onClick={() => onSelectAyahToPlay(ayah, false)}
                  />
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <footer className="page-running-footer mushaf-running-footer">
          <span className="footer-flourish">─── ✦ </span>
          <span className="page-number-medallion">{toArabicDigits(pageModel.pageNumber)}</span>
          <span className="footer-flourish"> ✦ ───</span>
        </footer>
      </article>
    );
  }
);
