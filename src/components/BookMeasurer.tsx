import React, { useEffect, useRef } from 'react';
import type { BookBlock } from '../data/bookContent';
import {
  expandAyahsToInlineSegments,
  splitSafeParagraphs,
} from '../utils/bookPaginator';
import type { MeasuredBlockMetrics } from '../utils/bookPaginator';
import { toArabicDigits } from '../utils/arabicNumerals';

interface BookMeasurerProps {
  blocks: BookBlock[];
  innerWidth: number;
  fontScale: number;
  onMeasured: (metrics: MeasuredBlockMetrics) => void;
}

const MeasureCounterBox: React.FC<{ label: string; target: number }> = ({ label, target }) => (
  <div className="tap-counter-wrap">
    <div className="tap-counter-main">
      <span className="tap-counter-ring-box">
        <span className="tap-counter-num">{toArabicDigits(target)}</span>
      </span>
      <span className="tap-counter-info">
        <span className="tap-counter-title">{label}</span>
        <span className="tap-counter-sub">اضغط بعد كل قراءة • المتبقي {toArabicDigits(target)} مرات</span>
      </span>
    </div>
  </div>
);

export const BookMeasurer: React.FC<BookMeasurerProps> = ({
  blocks,
  innerWidth,
  fontScale,
  onMeasured,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (innerWidth < 120) return;
    let cancelled = false;

    const measureNow = () => {
      if (cancelled || !rootRef.current) return;
      const root = rootRef.current;

      const metrics: MeasuredBlockMetrics = {
        surahs: {},
        duaChromeHeight: {},
        proseChromeHeight: {},
        atomicHeights: {},
      };

      for (const block of blocks) {
        if (block.type === 'chapter_plate' || block.type === 'colophon_seal') continue;

        const el = root.querySelector<HTMLElement>(`[data-mblock="${block.id}"]`);
        if (!el) continue;

        if (
          block.type === 'section_heading' ||
          block.type === 'anointing_guide' ||
          block.type === 'ayah_card'
        ) {
          metrics.atomicHeights[block.id] = Math.ceil(el.offsetHeight);
          continue;
        }

        if (block.type === 'prose_card') {
          const hdr = el.querySelector<HTMLElement>('[data-mpart="header"]');
          const itemEls = el.querySelectorAll<HTMLElement>('[data-mitem]');
          const itemHeights: number[] = [];
          itemEls.forEach((ie) => itemHeights.push(Math.ceil(ie.offsetHeight)));
          metrics.proseChromeHeight[block.id] = {
            headerH: hdr ? Math.ceil(hdr.offsetHeight) + 6 : 0,
            itemHeights,
          };
          continue;
        }

        if (block.type === 'dua_card') {
          const hdr = el.querySelector<HTMLElement>('[data-mpart="header"]');
          const paraEls = el.querySelectorAll<HTMLElement>('[data-mpara]');
          const noteEl = el.querySelector<HTMLElement>('[data-mpart="note"]');
          const cntEl = el.querySelector<HTMLElement>('[data-mpart="counter"]');
          const paraHeights: number[] = [];
          paraEls.forEach((pe) => paraHeights.push(Math.ceil(pe.offsetHeight)));
          metrics.duaChromeHeight[block.id] = {
            headerH: hdr ? Math.ceil(hdr.offsetHeight) + 8 : 36,
            paraHeights,
            noteH: noteEl ? Math.ceil(noteEl.offsetHeight) + 8 : 0,
            counterH: cntEl ? Math.ceil(cntEl.offsetHeight) + 10 : 0,
          };
          continue;
        }

        if (block.type === 'surah_full') {
          const hdr = el.querySelector<HTMLElement>('[data-mpart="header"]');
          const flow = el.querySelector<HTMLElement>('[data-mpart="flow"]');
          const cntEl = el.querySelector<HTMLElement>('[data-mpart="counter"]');
          const segEls = flow
            ? flow.querySelectorAll<HTMLElement>('[data-mseg]')
            : ([] as unknown as NodeListOf<HTMLElement>);

          const segTops: number[] = [];
          const segBottoms: number[] = [];
          segEls.forEach((se) => {
            const top = se.offsetTop;
            const h = se.offsetHeight;
            segTops.push(top);
            segBottoms.push(top + h);
          });

          const computedLineH = flow
            ? parseFloat(window.getComputedStyle(flow).lineHeight) || 34
            : 34;

          metrics.surahs[block.id] = {
            headerHeight: hdr ? Math.ceil(hdr.offsetHeight) + 8 : 68,
            counterHeight: cntEl ? Math.ceil(cntEl.offsetHeight) + 10 : 0,
            lineHeight: Math.ceil(computedLineH),
            segTops,
            segBottoms,
          };
        }
      }

      onMeasured(metrics);
    };

    const runAfterFonts = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // ignore
      }
      if (!cancelled) {
        requestAnimationFrame(() => {
          if (!cancelled) measureNow();
        });
      }
    };

    runAfterFonts();
    return () => {
      cancelled = true;
    };
  }, [blocks, innerWidth, fontScale, onMeasured]);

  return (
    <div
      ref={rootRef}
      className="book-measurer-stage"
      style={
        {
          width: `${innerWidth}px`,
          '--book-font-scale': fontScale,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {blocks.map((block) => {
        if (block.type === 'chapter_plate' || block.type === 'colophon_seal') return null;

        if (block.type === 'section_heading') {
          return (
            <div key={block.id} data-mblock={block.id} className="section-heading-box">
              {block.badge && <span className="section-heading-badge">{block.badge}</span>}
              <h3 className="section-heading-title">{block.title}</h3>
              {block.subtitle && <p className="section-heading-sub">{block.subtitle}</p>}
            </div>
          );
        }

        if (block.type === 'anointing_guide') {
          return (
            <div key={block.id} data-mblock={block.id} className="anointing-card">
              <div className="anointing-header">
                <span className="anointing-badge">✦ دَلِيلُ التَّطْبِيقِ اللَّيْلِيِّ المُصَوَّرِ ✦</span>
                <h3 className="anointing-title">{block.title}</h3>
                <p className="anointing-sub">{block.subtitle}</p>
              </div>
              <div className="anointing-zones">
                {block.zones.map((z, idx) => (
                  <div key={idx} className="anointing-zone-row">
                    <div className="zone-label">{z.label}</div>
                    <div className="zone-detail">{z.detail}</div>
                  </div>
                ))}
              </div>
              <div className="anointing-surahs-bar">
                <span className="surahs-bar-label">السُّوَرُ الأَرْبَعُ المُلَازِمَةُ:</span>
                {block.surahBadges.map((sb, idx) => (
                  <span key={idx} className="surah-pill-gold">
                    {sb}
                  </span>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === 'ayah_card') {
          return (
            <div key={block.id} data-mblock={block.id} className="ayah-card">
              <div className="ayah-card-top">
                <span className="ayah-ref-pill">۞ {block.surahRef}</span>
                <span className="ayah-theme-pill">{block.themeBadge}</span>
              </div>
              <div className="ayah-card-verse">
                {block.ayahText.replace(/\d+/g, (d) => toArabicDigits(d))}
              </div>
              {block.counter && (
                <MeasureCounterBox label={block.counter.label} target={block.counter.target} />
              )}
            </div>
          );
        }

        if (block.type === 'prose_card') {
          const safeParas = splitSafeParagraphs(block.paragraphs);
          const safeBullets = block.bullets ? splitSafeParagraphs(block.bullets) : [];
          return (
            <div key={block.id} data-mblock={block.id} className={`prose-card prose-${block.variant}`}>
              {block.title && (
                <div data-mpart="header" className="prose-card-header">
                  <span className="prose-ornament">۞</span>
                  <h3 className="prose-card-title">{block.title}</h3>
                </div>
              )}
              <div className="prose-card-body">
                {safeParas.map((p, i) => (
                  <p key={`p_${i}`} data-mitem="1" className="prose-para">
                    {p}
                  </p>
                ))}
                {safeBullets.map((b, i) => (
                  <div key={`b_${i}`} data-mitem="1" className="prose-bullet">
                    <span className="bullet-diamond">❖</span>
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === 'dua_card') {
          const safeParas = splitSafeParagraphs(block.paragraphs);
          return (
            <div
              key={block.id}
              data-mblock={block.id}
              className={`dua-card dua-${block.variant ?? 'emerald'}`}
            >
              <div data-mpart="header" className="dua-card-header">
                <span className="dua-badge">✦ {block.badge}</span>
                <h3 className="dua-title">{block.title}</h3>
              </div>
              <div className="dua-body">
                {safeParas.map((p, idx) => (
                  <p key={idx} data-mpara="1" className="dua-para">
                    {p}
                  </p>
                ))}
              </div>
              {block.note && (
                <div data-mpart="note" className="dua-note-box">
                  ❖ {block.note}
                </div>
              )}
              {block.counter && (
                <div data-mpart="counter">
                  <MeasureCounterBox label={block.counter.label} target={block.counter.target} />
                </div>
              )}
            </div>
          );
        }

        if (block.type === 'surah_full') {
          const segments = expandAyahsToInlineSegments(block.ayahs, block.highlightRange);
          return (
            <div key={block.id} data-mblock={block.id} className="surah-slice-box">
              <div data-mpart="header" className="surah-header-ornate">
                {block.purposeBadge && (
                  <div className="surah-purpose-ribbon">{block.purposeBadge}</div>
                )}
                <div className="surah-cartouche">
                  <span className="cartouche-side">﴿ {toArabicDigits(block.surahNumber)} ﴾</span>
                  <h3 className="cartouche-name">{block.surahName}</h3>
                  <span className="cartouche-meta">
                    {block.ayahCountLabel.replace(/\d+/g, (d) => toArabicDigits(d))}
                  </span>
                </div>
                {block.showBismillah && (
                  <div className="surah-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
                )}
              </div>
              <div data-mpart="flow" className="quran-flow" style={{ position: 'relative' }}>
                {segments.map((seg, i) => (
                  <span
                    key={i}
                    data-mseg={i}
                    className={`ayah-inline-seg ${seg.isHighlighted ? 'ayah-highlighted' : ''}`}
                  >
                    {seg.text}{' '}
                    {seg.showEndMarker && (
                      <span className="ayah-end-rosette">﴿{toArabicDigits(seg.ayahNum)}﴾ </span>
                    )}
                  </span>
                ))}
              </div>
              {block.counter && (
                <div data-mpart="counter" className="surah-counter-footer">
                  <MeasureCounterBox label={block.counter.label} target={block.counter.target} />
                </div>
              )}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};
