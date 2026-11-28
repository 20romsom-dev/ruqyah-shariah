import React, { useMemo, useRef, useLayoutEffect, useState } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { MushafPageModel, MushafAyahEntry } from '../utils/mushafTypes';
import { computeWordCumulativeFractions } from '../utils/recitationQueue';
import { TajweedWordContent } from '../utils/tajweedParser';
import { toArabicDigits } from '../utils/arabicNumerals';

export type MushafEditionId = 'madani-emerald' | 'makki-gold' | 'shami-cream' | 'night-haramain';
export type MushafSurfaceTone = 'light' | 'dark';

interface MushafPageSurfaceProps {
  kind: 'front_cover' | 'back_cover' | 'inner';
  side?: 'single' | 'right' | 'left';
  pageModel?: MushafPageModel;
  mushafEdition?: MushafEditionId;
  mushafTone?: MushafSurfaceTone;
  compactLandscape?: boolean;
  zoomScale?: number;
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
    mushafTone = 'light',
    compactLandscape = false,
    zoomScale = 1,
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
    const [fitState, setFitState] = useState<{
      fontPx: number;
      lineHeight: number;
      needsLandscapeScroll: boolean;
    }>({
      fontPx: 20,
      lineHeight: 2.0,
      needsLandscapeScroll: false,
    });

    // Smart Fit + Elderly Comfort Zoom Engine:
    // - At 100% (zoomScale === 1): 100% Zero-Scroll fit inside the gilded Mushaf frame!
    // - When Zoomed (105%..220%): True crisp vector font scaling (up to 46px!) with smooth vertical scroll
    //   and zero horizontal clipping so elderly readers can enlarge any Surah/page effortlessly!
    useLayoutEffect(() => {
      if (kind !== 'inner' || !pageModel || !frameRef.current || !flowRef.current) return;
      const frame = frameRef.current;
      const flow = flowRef.current;

      const measureAndFit = () => {
        const style = window.getComputedStyle(frame);
        const padV =
          (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) + 3;
        const availH = frame.clientHeight - padV;
        if (availH <= 70) return;

        const isOpening = pageModel.pageNumber === 1 || pageModel.pageNumber === 2;
        const maxFont = isOpening ? 26 : compactLandscape ? 21 : 23.5;
        const minZeroScrollFont = compactLandscape ? 13.8 : 11.5;

        let lo = minZeroScrollFont;
        let hi = maxFont;
        let bestFont = minZeroScrollFont;
        let bestLh = isOpening ? 2.15 : compactLandscape ? 1.66 : 1.92;
        let fittedWithoutScroll = false;

        for (let iter = 0; iter < 7; iter++) {
          const mid = (lo + hi) / 2;
          const lh = isOpening
            ? compactLandscape
              ? 1.92
              : 2.2
            : compactLandscape
            ? mid >= 16.5
              ? 1.74
              : 1.64
            : mid >= 18
            ? 1.98
            : mid >= 15.5
            ? 1.88
            : 1.78;
          flow.style.fontSize = `${mid.toFixed(2)}px`;
          flow.style.lineHeight = lh.toFixed(2);

          if (flow.scrollHeight <= availH) {
            bestFont = mid;
            bestLh = lh;
            fittedWithoutScroll = true;
            lo = mid;
          } else {
            hi = mid;
          }
        }

        let needsScroll = false;
        if (compactLandscape && !fittedWithoutScroll) {
          bestFont = side === 'single' ? 17.0 : 15.2;
          bestLh = 1.76;
          needsScroll = true;
        }

        // Apply user comfort zoom (1.0x .. 2.2x) for crisp large Quranic script!
        const safeZoom = Math.max(1, Math.min(2.2, zoomScale || 1));
        if (safeZoom > 1.02) {
          bestFont = Math.min(46, bestFont * safeZoom);
          bestLh = Math.max(1.94, Math.min(2.26, bestLh + (safeZoom - 1) * 0.14));
          needsScroll = true;
        }

        flow.style.fontSize = `${bestFont.toFixed(2)}px`;
        flow.style.lineHeight = bestLh.toFixed(2);
        setFitState({ fontPx: bestFont, lineHeight: bestLh, needsLandscapeScroll: needsScroll });
      };

      measureAndFit();
      const ro = new ResizeObserver(() => measureAndFit());
      ro.observe(frame);
      return () => ro.disconnect();
    }, [kind, pageModel, compactLandscape, side, zoomScale]);

    // Auto-scroll active verse into view when phone landscape leaf is scrollable
    useLayoutEffect(() => {
      if (!fitState.needsLandscapeScroll || !frameRef.current) return;
      const targetId = activeUnitDomId || searchHighlightDomId;
      if (!targetId) return;
      const el = frameRef.current.querySelector(`#${CSS.escape(targetId)}`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, [activeUnitDomId, searchHighlightDomId, fitState.needsLandscapeScroll]);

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
                المصحف الشريف كاملاً بالطبعات المدنية والمكية والشامية بالتصميم النهاري الفاتح والليلي الداكن، متزامناً مع ١٤ قارئاً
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
    const effectiveTone: MushafSurfaceTone =
      mushafEdition === 'night-haramain' ? 'dark' : mushafTone;

    return (
      <article
        className={`book-paper-page mushaf-sacred-page edition-${mushafEdition} mushaf-tone-${effectiveTone} side-${side} ${
          isOpeningPages ? 'is-mushaf-opening-page' : ''
        } ${compactLandscape ? 'is-landscape-mushaf' : ''}`}
        aria-label={`صفحة المصحف ${pageModel.pageNumber}`}
      >
        <span className="corner-arabesque tl" aria-hidden="true" />
        <span className="corner-arabesque tr" aria-hidden="true" />
        <span className="corner-arabesque bl" aria-hidden="true" />
        <span className="corner-arabesque br" aria-hidden="true" />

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

        <div
          ref={frameRef}
          className={`mushaf-inner-scroll-frame ${
            fitState.needsLandscapeScroll ? 'mushaf-landscape-scroll-frame' : 'mushaf-no-scroll-frame'
          }`}
          onPointerDown={(e) => {
            if (fitState.needsLandscapeScroll) {
              // Allow vertical touch scroll while still letting horizontal edge buttons flip pages
              e.stopPropagation();
            }
          }}
        >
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
