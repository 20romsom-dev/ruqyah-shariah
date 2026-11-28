import React, { useMemo } from 'react';
import { Play, Sparkles, BookOpen } from 'lucide-react';
import type { LibraryBookDefinition } from '../data/libraryCatalog';
import type { BookBlock } from '../data/bookContent';
import { TapCountdown } from './TapCountdown';
import { toArabicDigits } from '../utils/arabicNumerals';

interface EssenceDirectViewProps {
  bookMeta: LibraryBookDefinition;
  fontScale: number;
  counters: Record<string, number>;
  listeningEnabled: boolean;
  onClickPlayBlock?: (blockId: string) => void;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
  onSwitchToBookMode: () => void;
}

/**
 * Pure, direct "Essence Mode" (وضع الجوهر المباشر):
 * Strips away covers, artwork plates, long introductions, commentary notes, and book-flipping.
 * Displays ONLY the core Quranic verses, Duas, Adhkar, Hadiths, and tap counters — straight to the point!
 */
export const EssenceDirectView: React.FC<EssenceDirectViewProps> = ({
  bookMeta,
  fontScale,
  counters,
  listeningEnabled,
  onClickPlayBlock,
  onDecrementCounter,
  onResetCounter,
  onSwitchToBookMode,
}) => {
  const coreBlocks = useMemo<BookBlock[]>(
    () =>
      bookMeta.blocks.filter(
        (b) => b.type === 'surah_full' || b.type === 'ayah_card' || b.type === 'dua_card'
      ),
    [bookMeta.blocks]
  );

  return (
    <div
      className="essence-direct-container"
      id="essence-direct-view"
      dir="rtl"
      style={{ '--essence-font-scale': String(fontScale) } as React.CSSProperties}
    >
      <div className="essence-direct-header">
        <div>
          <span className="essence-mode-pill">
            <Sparkles size={13} /> وَضْعُ الجَوْهَرِ المُبَاشِرِ • بِدُونِ صُوَرٍ أَوْ مُقَدِّمَاتٍ
          </span>
          <h1 className="essence-book-title">{bookMeta.cardTitle}</h1>
          <p className="essence-book-count">
            {toArabicDigits(coreBlocks.length)} عُنْصُراً مُبَاشِراً (قُرْآنٌ وَأَدْعِيَةٌ وَأَذْكَارٌ فِي الصَّمِيمِ)
          </p>
        </div>
        <button
          type="button"
          className="topbar-btn"
          onClick={onSwitchToBookMode}
          title="التبديل إلى نظام الكتاب المصوّر"
        >
          <BookOpen size={14} />
          <span>نظام الكتاب</span>
        </button>
      </div>

      <div className="essence-cards-list">
        {coreBlocks.map((block, idx) => {
          const itemNum = toArabicDigits(idx + 1);

          if (block.type === 'surah_full') {
            return (
              <article key={block.id} className="essence-card essence-card-quran">
                <header className="essence-card-head">
                  <div className="essence-card-head-right">
                    <span className="essence-index-badge">{itemNum}</span>
                    <h2 className="essence-card-title">{block.surahName}</h2>
                  </div>
                  {listeningEnabled && onClickPlayBlock && (
                    <button
                      type="button"
                      className="essence-play-chip"
                      onClick={() => onClickPlayBlock(block.id)}
                      title="تشغيل التلاوة بصوت الشيخ"
                    >
                      <Play size={13} /> تلاوة
                    </button>
                  )}
                </header>

                {block.showBismillah && (
                  <p className="essence-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
                )}

                <p className="essence-quran-text">
                  {block.ayahs.map((a) => (
                    <React.Fragment key={a.n}>
                      <span>{a.t}</span>{' '}
                      <span className="essence-ayah-num">﴿{toArabicDigits(a.n)}﴾</span>{' '}
                    </React.Fragment>
                  ))}
                </p>

                {block.counter && (
                  <div className="essence-counter-row">
                    <TapCountdown
                      id={block.counter.id}
                      target={block.counter.target}
                      remaining={
                        counters[block.counter.id] !== undefined
                          ? counters[block.counter.id]
                          : block.counter.target
                      }
                      unit={block.counter.unit}
                      label={block.counter.label}
                      onDecrement={() =>
                        onDecrementCounter(block.counter!.id, block.counter!.target)
                      }
                      onReset={() => onResetCounter(block.counter!.id, block.counter!.target)}
                    />
                  </div>
                )}
              </article>
            );
          }

          if (block.type === 'ayah_card') {
            return (
              <article key={block.id} className="essence-card essence-card-quran">
                <header className="essence-card-head">
                  <div className="essence-card-head-right">
                    <span className="essence-index-badge">{itemNum}</span>
                    <h2 className="essence-card-title">{block.surahRef}</h2>
                  </div>
                  {listeningEnabled && onClickPlayBlock && (
                    <button
                      type="button"
                      className="essence-play-chip"
                      onClick={() => onClickPlayBlock(block.id)}
                      title="تشغيل التلاوة بصوت الشيخ"
                    >
                      <Play size={13} /> تلاوة
                    </button>
                  )}
                </header>

                <p className="essence-quran-text">
                  {block.ayahRefs && block.ayahRefs.length > 0 ? (
                    block.ayahRefs.map((a, i) => (
                      <React.Fragment key={`${a.surah}_${a.ayah}_${i}`}>
                        <span>{a.text}</span>{' '}
                        <span className="essence-ayah-num">﴿{toArabicDigits(a.ayah)}﴾</span>{' '}
                      </React.Fragment>
                    ))
                  ) : (
                    <span>{block.ayahText}</span>
                  )}
                </p>

                {block.counter && (
                  <div className="essence-counter-row">
                    <TapCountdown
                      id={block.counter.id}
                      target={block.counter.target}
                      remaining={
                        counters[block.counter.id] !== undefined
                          ? counters[block.counter.id]
                          : block.counter.target
                      }
                      unit={block.counter.unit}
                      label={block.counter.label}
                      onDecrement={() =>
                        onDecrementCounter(block.counter!.id, block.counter!.target)
                      }
                      onReset={() => onResetCounter(block.counter!.id, block.counter!.target)}
                    />
                  </div>
                )}
              </article>
            );
          }

          if (block.type === 'dua_card') {
            return (
              <article key={block.id} className="essence-card essence-card-dua">
                <header className="essence-card-head">
                  <div className="essence-card-head-right">
                    <span className="essence-index-badge">{itemNum}</span>
                    <h2 className="essence-card-title">{block.title}</h2>
                  </div>
                  {listeningEnabled && onClickPlayBlock && (
                    <button
                      type="button"
                      className="essence-play-chip"
                      onClick={() => onClickPlayBlock(block.id)}
                      title="استماع"
                    >
                      <Play size={13} /> استماع
                    </button>
                  )}
                </header>

                <div className="essence-dua-body">
                  {block.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="essence-dua-para">
                      {p}
                    </p>
                  ))}
                </div>

                {block.counter && (
                  <div className="essence-counter-row">
                    <TapCountdown
                      id={block.counter.id}
                      target={block.counter.target}
                      remaining={
                        counters[block.counter.id] !== undefined
                          ? counters[block.counter.id]
                          : block.counter.target
                      }
                      unit={block.counter.unit}
                      label={block.counter.label}
                      onDecrement={() =>
                        onDecrementCounter(block.counter!.id, block.counter!.target)
                      }
                      onReset={() => onResetCounter(block.counter!.id, block.counter!.target)}
                    />
                  </div>
                )}
              </article>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};
