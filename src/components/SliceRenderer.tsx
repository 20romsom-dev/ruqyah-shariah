import React from 'react';
import { Volume2 } from 'lucide-react';
import type { RenderedSlice } from '../utils/bookPaginator';
import { toArabicDigits } from '../utils/arabicNumerals';
import { TapCountdown } from './TapCountdown';
import { SynchronizedWords } from './SynchronizedWords';

interface SliceRendererProps {
  slice: RenderedSlice;
  totalPages: number;
  counters: Record<string, number>;
  activeUnitDomId: string | null;
  onClickPlayUnit?: (unitDomId: string) => void;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
}

export const SliceRenderer: React.FC<SliceRendererProps> = React.memo(
  ({
    slice,
    totalPages,
    counters,
    activeUnitDomId,
    onClickPlayUnit,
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
                <span className="prose-ornament" aria-hidden="true">
                  ۞
                </span>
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
                    <span className="bullet-diamond" aria-hidden="true">
                      ❖
                    </span>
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
              {slice.subtitle && <p className="anointing-sub">{slice.subtitle}</p>}
            </div>
            <div className="anointing-zones">
              {slice.zones.map((z, idx) => (
                <div key={idx} className="anointing-zone-row">
                  <div className="zone-label">{z.label}</div>
                  <div className="zone-detail">{z.detail}</div>
                </div>
              ))}
            </div>
            {slice.surahBadges.length > 0 && (
              <div className="anointing-surahs-bar">
                <span className="surahs-bar-label">السُّوَرُ الأَرْبَعُ المُلَازِمَةُ:</span>
                {slice.surahBadges.map((sb, idx) => (
                  <span key={idx} className="surah-pill-gold">
                    {sb}
                  </span>
                ))}
              </div>
            )}
          </div>
        );

      case 'ayah_card': {
        const firstRefId = `sync_${slice.key}_ref_0`;
        const isCardReciting = slice.ayahRefs.some(
          (_, rIdx) => activeUnitDomId === `sync_${slice.key}_ref_${rIdx}`
        );

        return (
          <div className={`ayah-card ${isCardReciting ? 'is-block-reciting' : ''}`}>
            <div className="ayah-card-top">
              <span className="ayah-ref-pill">۞ {slice.surahRef}</span>
              <button
                type="button"
                className="inline-listen-chip"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onClickPlayUnit?.(firstRefId);
                }}
                title="استماع لهذه الآية بصوت الشيخ"
              >
                <Volume2 size={12} />
                <span>{slice.themeBadge}</span>
              </button>
            </div>
            <div className="ayah-card-verse">
              {slice.ayahRefs.map((ar, rIdx) => {
                const uId = `sync_${slice.key}_ref_${rIdx}`;
                return (
                  <SynchronizedWords
                    key={uId}
                    unitDomId={uId}
                    text={ar.text}
                    isActive={activeUnitDomId === uId}
                    trailingMarker={`﴿${toArabicDigits(ar.ayah)}﴾`}
                    onClickStart={onClickPlayUnit}
                  />
                );
              })}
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
      }

      case 'dua_slice': {
        const firstParaId = `sync_${slice.key}_para_0`;
        const isDuaActive = slice.paragraphs.some(
          (_, pIdx) => activeUnitDomId === `sync_${slice.key}_para_${pIdx}`
        );

        return (
          <div className={`dua-card dua-${slice.variant} ${isDuaActive ? 'is-block-reciting' : ''}`}>
            <div className="dua-card-header">
              <div className="dua-header-row">
                <span className="dua-badge">
                  {slice.isContinuation ? `تَتِمَّةٌ • ${slice.badge}` : `✦ ${slice.badge}`}
                </span>
                <button
                  type="button"
                  className="inline-listen-chip dua-listen-chip"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onClickPlayUnit?.(firstParaId);
                  }}
                  title="قراءة متزامنة للدعاء"
                >
                  <Volume2 size={11} />
                  <span>قراءة</span>
                </button>
              </div>
              {!slice.isContinuation && <h3 className="dua-title">{slice.title}</h3>}
            </div>
            <div className="dua-body">
              {slice.paragraphs.map((p, idx) => {
                const uId = `sync_${slice.key}_para_${idx}`;
                return (
                  <p key={idx} className="dua-para">
                    <SynchronizedWords
                      unitDomId={uId}
                      text={p}
                      isActive={activeUnitDomId === uId}
                      onClickStart={onClickPlayUnit}
                    />
                  </p>
                );
              })}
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
      }

      case 'surah_slice': {
        const bismillahId = `sync_${slice.key}_bismillah`;
        const firstPlayableId = slice.showBismillah
          ? bismillahId
          : `sync_${slice.key}_seg_${slice.segments[0]?.segIndex ?? 0}`;
        const isSurahReciting =
          activeUnitDomId === bismillahId ||
          slice.segments.some((sg) => activeUnitDomId === `sync_${slice.key}_seg_${sg.segIndex}`);

        return (
          <div className={`surah-slice-box ${isSurahReciting ? 'is-block-reciting' : ''}`}>
            {slice.showHeader ? (
              <div className="surah-header-ornate">
                {slice.purposeBadge && (
                  <div className="surah-purpose-ribbon">{slice.purposeBadge}</div>
                )}
                <div className="surah-cartouche">
                  <button
                    type="button"
                    className="surah-play-badge-btn"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onClickPlayUnit?.(firstPlayableId);
                    }}
                    title="استماع للسورة بصوت الشيخ"
                  >
                    <Volume2 size={13} />
                    <span>تلاوة</span>
                  </button>
                  <h3 className="cartouche-name">{slice.surahName}</h3>
                  <span className="cartouche-meta">{slice.ayahCountLabel}</span>
                </div>
                {slice.showBismillah && (
                  <div className="surah-bismillah">
                    <SynchronizedWords
                      unitDomId={bismillahId}
                      text="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"
                      isActive={activeUnitDomId === bismillahId}
                      onClickStart={onClickPlayUnit}
                    />
                  </div>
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
              {slice.segments.map((seg) => {
                const uId = `sync_${slice.key}_seg_${seg.segIndex}`;
                return (
                  <SynchronizedWords
                    key={uId}
                    unitDomId={uId}
                    text={seg.text}
                    isActive={activeUnitDomId === uId}
                    trailingMarker={
                      seg.showEndMarker ? `﴿${toArabicDigits(seg.ayahNum)}﴾` : undefined
                    }
                    className={`ayah-inline-seg ${seg.isHighlighted ? 'ayah-highlighted' : ''}`}
                    onClickStart={onClickPlayUnit}
                  />
                );
              })}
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
      }

      case 'colophon_seal':
        return (
          <div className="colophon-seal-card">
            <div className="colophon-rosette" aria-hidden="true">
              ۞
            </div>
            <span className="colophon-badge">خَاتِمَةُ الكِتَابِ وَتَمَامُ النِّعْمَةِ</span>
            <h2 className="colophon-title">تَمَّ بِحَمْدِ اللَّهِ وَحُسْنِ تَوْفِيقِهِ</h2>
            <p className="colophon-text">
              تَمَّ جَمْعُ وَتَحْرِيرُ وَضَبْطُ كِتَابِ{' '}
              <strong>«الشِّفَاءُ وَالحِصْنُ المَنِيع»</strong> كَامِلَ السُّوَرِ وَالآيَاتِ
              وَالأَدْعِيَةِ وَالأَوْرَادِ فِي{' '}
              <strong>{toArabicDigits(totalPages)} صَفْحَةً</strong> مُتَوَازِنَةً مَضْبُوطَةً.
            </p>
            <div className="colophon-prayer">
              «اللَّهُمَّ اجْعَلْهُ نُوراً وَشِفَاءً لَا يُغَادِرُ سَقَماً، وَحِرْزاً حَصِيناً
              لِكَاتِبِهِ وَقَارِئِهِ وَأَهْلِهِ وَزَوْجِهِ وَذُرِّيَّتِهِ وَسَائِرِ المُسْلِمِينَ،
              وَآخِرُ دَعْوَانَا أَنِ الحَمْدُ لِلَّهِ رَبِّ العَالَمِينَ.»
            </div>
            <div className="colophon-ornament-line">✦ ✧ ۞ ✧ ✦</div>
          </div>
        );
    }
  }
);
