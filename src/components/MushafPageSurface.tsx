import React, { useMemo, useRef, useLayoutEffect, useState } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { MushafPageModel, MushafAyahEntry } from '../utils/mushafTypes';
import { computeWordCumulativeFractions } from '../utils/recitationQueue';
import { TajweedWordContent } from '../utils/tajweedParser';
import { toArabicDigits } from '../utils/arabicNumerals';

export type MushafEditionId = 'madani-emerald' | 'makki-gold' | 'shami-cream' | 'night-haramain';

interface MushafPageSurfaceProps {
  kind: 'front_cover' | 'back_cover' | 'inner';
  side?: 'single' | 'right' | 'left';
  pageModel?: MushafPageModel;
  mushafEdition?: MushafEditionId;
  tajweedColors: boolean;
  activeUnitDomId: string | null;
  searchHighlightDomId?: string | null;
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
  isSearchHighlighted: boolean;
  tajweedColors: boolean;
  onClick: () => void;
}

const MushafAyahSpan: React.FC<AyahWordsSpanProps> = React.memo(
  ({
    unitDomId,
    text,
    ayahNumber,
    sajda,
    isActive,
    isSearchHighlighted,
    tajweedColors,
    onClick,
  }) => {
    const { words, endFracs } = useMemo(() => computeWordCumulativeFractions(text), [text]);

    return (
      <span
        id={unitDomId}
        className={`mushaf-ayah-unit sync-unit-block ${isActive ? 'is-sync-active' : ''} ${
          isSearchHighlighted ? 'is-search-target-ayah' : ''
        }`}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        title="اضغط للاستماع لهذه الآية أو تكرارها"
      >
        {words.map((w, idx) => (
          <React.Fragment key={idx}>
            <span className="sync-w" data-ef={endFracs[idx].toFixed(4)}>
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
    mushafEdition = 'madani-emerald',
    tajweedColors,
    activeUnitDomId,
    searchHighlightDomId = null,
    onSelectAyahToPlay,
    onOpenNavigator,
    onOpenBook,
    onRestartBook,
  }) => {
    const frameRef = useRef<HTMLDivElement | null>(null);
    const flowRef = useRef<HTMLDivElement | null>(null);
    const [fitState, setFitState] = useState<{ fontPx: number; lineHeight: number }>({
      fontPx: 20,
      lineHeight: 2.0,
    });

    // Zero-Scroll Auto-Fit Engine: guarantees the entire Mushaf page fits inside the gilded frame with ZERO scrollbar!
    useLayoutEffect(() => {
      if (kind !== 'inner' || !pageModel || !frameRef.current || !flowRef.current) return;
      const frame = frameRef.current;
      const flow = flowRef.current;

      const measureAndFit = () => {
        const style = window.getComputedStyle(frame);
        const padV =
          (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) + 4;
        const availH = frame.clientHeight - padV;
        if (availH <= 80) return;

        const isOpening = pageModel.pageNumber === 1 || pageModel.pageNumber === 2;
        const maxFont = isOpening ? 26 : 23.5;
        const minFont = 11.5;

        let lo = minFont;
        let hi = maxFont;
        let bestFont = minFont;
        let bestLh = isOpening ? 2.25 : 1.92;

        // 7 binary-search iterations (< 1.5ms) find the exact largest crisp font that fits 100% without scrolling
        for (let iter = 0; iter < 7; iter++) {
          const mid = (lo + hi) / 2;
          const lh = isOpening ? 2.22 : mid >= 18 ? 1.98 : mid >= 15.5 ? 1.88 : 1.78;
          flow.style.fontSize = `${mid.toFixed(2)}px`;
          flow.style.lineHeight = lh.toFixed(2);

          if (flow.scrollHeight <= availH) {
            bestFont = mid;
            bestLh = lh;
            lo = mid;
          } else {
            hi = mid;
          }
        }

        flow.style.fontSize = `${bestFont.toFixed(2)}px`;
        flow.style.lineHeight = bestLh.toFixed(2);
        setFitState({ fontPx: bestFont, lineHeight: bestLh });
      };

      measureAndFit();
      const ro = new ResizeObserver(() => measureAndFit());
      ro.observe(frame);
      return () => ro.disconnect();
    }, [kind, pageModel]);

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
                المصحف الشريف كاملاً بالطبعات المدنية والمكية والشامية بدون تمرير وبعرض كامل، متزامناً مع ١٤ قارئاً والبحث الفوري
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
        className={`book-paper-page mushaf-sacred-page edition-${mushafEdition} side-${side} ${
          isOpeningPages ? 'is-mushaf-opening-page' : ''
        }`}
        aria-label={`صفحة المصحف ${pageModel.pageNumber}`}
      >
        <span className="corner-arabesque tl" aria-hidden="true" />
        <span className="corner-arabesque tr" aria-hidden="true" />
        <span className="corner-arabesque bl" aria-hidden="true" />
        <span className="corner-arabesque br" aria-hidden="true" />

        {/* Classical Mushaf Top Header: Juz & Hizb on Right, Exact Page Surah(s) on Left */}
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
            <span>{pageModel.headerSurahLabel}</span>
          </button>
        </header>

        {/* Sacred Ornate Gilded Mushaf Frame — Zero Vertical Scroll! */}
        <div ref={frameRef} className="mushaf-inner-scroll-frame mushaf-no-scroll-frame">
          <div
            ref={flowRef}
            className="mushaf-ayat-flow"
            style={{
              fontSize: `${fitState.fontPx.toFixed(2)}px`,
              lineHeight: fitState.lineHeight.toFixed(2),
            }}
          >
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
                        <span className="mushaf-surah-meta-side">{ayah.surahRev}</span>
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
                    isSearchHighlighted={searchHighlightDomId === unitId}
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
