import React from 'react';
import type { RenderedSlice } from '../utils/bookPaginator';
import { toArabicDigits } from '../utils/arabicNumerals';
import { TapCountdown } from './TapCountdown';

interface SliceRendererProps {
  slice: RenderedSlice;
  totalPages: number;
  counters: Record<string, number>;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
}

export const SliceRenderer: React.FC<SliceRendererProps> = ({
  slice,
  totalPages,
  counters,
  onDecrementCounter,
  onResetCounter,
}) => {
  const getRemaining = (id: string, target: number) =>
    counters[id] !== undefined ? counters[id] : target;

  switch (slice.kind) {
    case 'chapter_plate':
      return (
        <div className="chapter-plate-card">
          <div className="chapter-plate-img-frame">
            <img
              src={slice.image}
              alt={slice.title}
              className="chapter-plate-img"
              loading="eager"
              decoding="async"
            />
            <div className="chapter-plate-vignette" />
          </div>
          <div className="chapter-plate-caption">
            <span className="chapter-plate-badge">✦ {slice.chapterLabel} ✦</span>
            <h2 className="chapter-plate-title">{slice.title}</h2>
            <p className="chapter-plate-sub">{slice.subtitle}</p>
            <div className="chapter-plate-epigraph">{slice.epigraph}</div>
          </div>
        </div>
      );

    case 'section_heading':
      return (
        <div className="section-heading-box">
          {slice.badge && <span className="section-heading-badge">{slice.badge}</span>}
          <h3 className="section-heading-title">{slice.title}</h3>
          {slice.subtitle && <p className="section-heading-sub">{slice.subtitle}</p>}
        </div>
      );

    case 'prose_slice':
      return (
        <div className={`prose-card prose-${slice.variant}`}>
          {slice.title && (
            <div className="prose-card-header">
              <span className="prose-ornament" aria-hidden="true">۞</span>
              <h3 className="prose-card-title">
                {slice.isContinuation ? `تَتِمَّةٌ: ${slice.title}` : slice.title}
              </h3>
            </div>
          )}
          <div className="prose-card-body">
            {slice.items.map((item, i) =>
              item.type === 'p' ? (
                <p key={i} className="prose-para">
                  {item.text}
                </p>
              ) : (
                <div key={i} className="prose-bullet">
                  <span className="bullet-diamond" aria-hidden="true">❖</span>
                  <span>{item.text}</span>
                </div>
              )
            )}
          </div>
        </div>
      );

    case 'anointing_guide':
      return (
        <div className="anointing-card">
          <div className="anointing-header">
            <span className="anointing-badge">✦ دَلِيلُ التَّطْبِيقِ اللَّيْلِيِّ المُصَوَّرِ ✦</span>
            <h3 className="anointing-title">{slice.title}</h3>
            <p className="anointing-sub">{slice.subtitle}</p>
          </div>
          <div className="anointing-zones">
            {slice.zones.map((z, idx) => (
              <div key={idx} className="anointing-zone-row">
                <div className="zone-label">{z.label}</div>
                <div className="zone-detail">{z.detail}</div>
              </div>
            ))}
          </div>
          <div className="anointing-surahs-bar">
            <span className="surahs-bar-label">السُّوَرُ الأَرْبَعُ المُلَازِمَةُ:</span>
            {slice.surahBadges.map((sb, idx) => (
              <span key={idx} className="surah-pill-gold">
                {sb}
              </span>
            ))}
          </div>
        </div>
      );

    case 'ayah_card':
      return (
        <div className="ayah-card">
          <div className="ayah-card-top">
            <span className="ayah-ref-pill">۞ {slice.surahRef}</span>
            <span className="ayah-theme-pill">{slice.themeBadge}</span>
          </div>
          <div className="ayah-card-verse">
            {slice.ayahText.replace(/\d+/g, (d) => toArabicDigits(d))}
          </div>
          {slice.counter && (
            <TapCountdown
              id={slice.counter.id}
              target={slice.counter.target}
              unit={slice.counter.unit}
              label={slice.counter.label}
              remaining={getRemaining(slice.counter.id, slice.counter.target)}
              onDecrement={onDecrementCounter}
              onReset={onResetCounter}
            />
          )}
        </div>
      );

    case 'dua_slice':
      return (
        <div className={`dua-card dua-${slice.variant}`}>
          <div className="dua-card-header">
            <span className="dua-badge">
              {slice.isContinuation ? `تَتِمَّةٌ • ${slice.badge}` : `✦ ${slice.badge}`}
            </span>
            {!slice.isContinuation && <h3 className="dua-title">{slice.title}</h3>}
          </div>
          <div className="dua-body">
            {slice.paragraphs.map((p, idx) => (
              <p key={idx} className="dua-para">
                {p}
              </p>
            ))}
          </div>
          {slice.note && <div className="dua-note-box">❖ {slice.note}</div>}
          {slice.counter && (
            <TapCountdown
              id={slice.counter.id}
              target={slice.counter.target}
              unit={slice.counter.unit}
              label={slice.counter.label}
              remaining={getRemaining(slice.counter.id, slice.counter.target)}
              onDecrement={onDecrementCounter}
              onReset={onResetCounter}
            />
          )}
        </div>
      );

    case 'surah_slice':
      return (
        <div className="surah-slice-box">
          {slice.showHeader ? (
            <div className="surah-header-ornate">
              {slice.purposeBadge && (
                <div className="surah-purpose-ribbon">{slice.purposeBadge}</div>
              )}
              <div className="surah-cartouche">
                <span className="cartouche-side">﴿ {toArabicDigits(slice.surahNumber)} ﴾</span>
                <h3 className="cartouche-name">{slice.surahName}</h3>
                <span className="cartouche-meta">
                  {slice.ayahCountLabel.replace(/\d+/g, (d) => toArabicDigits(d))}
                </span>
              </div>
              {slice.showBismillah && (
                <div className="surah-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
              )}
            </div>
          ) : (
            <div className="surah-continuation-bar">
              <span>۞ تَتِمَّةُ {slice.surahName}</span>
              <span>
                الآيَاتُ {toArabicDigits(slice.segments[0]?.ayahNum ?? 1)} –{' '}
                {toArabicDigits(slice.segments[slice.segments.length - 1]?.ayahNum ?? 1)}
              </span>
            </div>
          )}

          <div className="quran-flow">
            {slice.segments.map((seg, i) => (
              <span
                key={i}
                className={`ayah-inline-seg ${seg.isHighlighted ? 'ayah-highlighted' : ''}`}
              >
                {seg.text}{' '}
                {seg.showEndMarker && (
                  <span className="ayah-end-rosette" aria-label={`آية ${seg.ayahNum}`}>
                    ﴿{toArabicDigits(seg.ayahNum)}﴾{' '}
                  </span>
                )}
              </span>
            ))}
          </div>

          {slice.counter && (
            <div className="surah-counter-footer">
              <TapCountdown
                id={slice.counter.id}
                target={slice.counter.target}
                unit={slice.counter.unit}
                label={slice.counter.label}
                remaining={getRemaining(slice.counter.id, slice.counter.target)}
                onDecrement={onDecrementCounter}
                onReset={onResetCounter}
              />
            </div>
          )}
        </div>
      );

    case 'colophon_seal':
      return (
        <div className="colophon-seal-card">
          <div className="colophon-rosette" aria-hidden="true">۞</div>
          <span className="colophon-badge">خَاتِمَةُ الكِتَابِ وَتَمَامُ النِّعْمَةِ</span>
          <h2 className="colophon-title">تَمَّ بِحَمْدِ اللَّهِ وَحُسْنِ تَوْفِيقِهِ</h2>
          <p className="colophon-text">
            تَمَّ جَمْعُ وَتَحْرِيرُ وَضَبْطُ كِتَابِ <strong>«الشِّفَاءُ وَالحِصْنُ المَنِيع»</strong>{' '}
            كَامِلَ السُّوَرِ وَالآيَاتِ وَالأَدْعِيَةِ وَالأَوْرَادِ فِي{' '}
            <strong>{toArabicDigits(totalPages)} صَفْحَةً</strong> مُتَوَازِنَةً مَضْبُوطَةً.
          </p>
          <div className="colophon-prayer">
            «اللَّهُمَّ اجْعَلْهُ نُوراً وَشِفَاءً لَا يُغَادِرُ سَقَماً، وَحِرْزاً حَصِيناً لِكَاتِبِهِ
            وَقَارِئِهِ وَأَهْلِهِ وَزَوْجِهِ وَذُرِّيَّتِهِ وَسَائِرِ المُسْلِمِينَ، وَآخِرُ دَعْوَانَا
            أَنِ الحَمْدُ لِلَّهِ رَبِّ العَالَمِينَ.»
          </div>
          <div className="colophon-ornament-line">✦ ✧ ۞ ✧ ✦</div>
        </div>
      );
  }
};
