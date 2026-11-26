import React, { useState } from 'react';
import { X, BookOpen, Sparkles, RotateCcw, Compass } from 'lucide-react';
import type { LibraryBookDefinition } from '../data/libraryCatalog';
import type { BookPageData } from '../utils/bookPaginator';
import { toArabicDigits } from '../utils/arabicNumerals';

interface TocModalProps {
  open: boolean;
  onClose: () => void;
  bookMeta: LibraryBookDefinition;
  pages: BookPageData[];
  onJumpToPage: (pageNumber1Based: number) => void;
  onResetAllCounters: () => void;
}

export const TocModal: React.FC<TocModalProps> = ({
  open,
  onClose,
  bookMeta,
  pages,
  onJumpToPage,
  onResetAllCounters,
}) => {
  const [tab, setTab] = useState<'chapters' | 'surahs' | 'duas'>('chapters');

  if (!open) return null;

  const findPageOfBlock = (blockId: string): number => {
    const found = pages.find((pg) => pg.slices.some((s) => s.sourceBlockId === blockId));
    return found ? found.pageNumber : 1;
  };

  const surahEntries = bookMeta.blocks.filter((b) => b.type === 'surah_full').map((b) => ({
    id: b.id,
    name: b.type === 'surah_full' ? b.surahName : '',
    badge: b.type === 'surah_full' ? b.purposeBadge || b.ayahCountLabel : '',
    page: findPageOfBlock(b.id),
  }));

  const duaEntries = bookMeta.blocks.filter((b) => b.type === 'dua_card').map((b) => ({
    id: b.id,
    title: b.type === 'dua_card' ? b.title : '',
    badge: b.type === 'dua_card' ? b.badge : '',
    page: findPageOfBlock(b.id),
  }));

  return (
    <div
      className="toc-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="فهرس الكتاب"
    >
      <div className="toc-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="toc-header">
          <div className="toc-title-row">
            <div className="toc-heading-group">
              <Compass size={19} className="gold-icon" />
              <h2>فِهْرِسُ: {bookMeta.cardTitle}</h2>
            </div>
            <button
              type="button"
              id="btn-close-toc"
              className="toc-close-btn"
              onClick={onClose}
              aria-label="إغلاق الفهرس"
            >
              <X size={19} />
            </button>
          </div>

          <div className="toc-tabs">
            <button
              type="button"
              className={`toc-tab ${tab === 'chapters' ? 'active' : ''}`}
              onClick={() => setTab('chapters')}
            >
              <BookOpen size={14} /> الأَبْوَابُ ({toArabicDigits(bookMeta.chapters.length)})
            </button>
            <button
              type="button"
              className={`toc-tab ${tab === 'surahs' ? 'active' : ''}`}
              onClick={() => setTab('surahs')}
            >
              <Sparkles size={14} /> السُّوَرُ ({toArabicDigits(surahEntries.length)})
            </button>
            <button
              type="button"
              className={`toc-tab ${tab === 'duas' ? 'active' : ''}`}
              onClick={() => setTab('duas')}
            >
              ۞ الأَدْعِيَةُ ({toArabicDigits(duaEntries.length)})
            </button>
          </div>
        </header>

        <div className="toc-list-body">
          {tab === 'chapters' &&
            bookMeta.chapters.map((ch) => {
              const pg = findPageOfBlock(ch.blockId);
              return (
                <button
                  key={ch.number}
                  type="button"
                  className="toc-item-btn"
                  onClick={() => {
                    onJumpToPage(pg);
                    onClose();
                  }}
                >
                  <span className="toc-item-num">{toArabicDigits(ch.number)}</span>
                  <span className="toc-item-text">
                    <strong>{ch.label}</strong>
                    <small>{ch.title}</small>
                  </span>
                  <span className="toc-page-pill">ص {toArabicDigits(pg)}</span>
                </button>
              );
            })}

          {tab === 'surahs' &&
            surahEntries.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className="toc-item-btn"
                onClick={() => {
                  onJumpToPage(s.page);
                  onClose();
                }}
              >
                <span className="toc-item-num">{toArabicDigits(idx + 1)}</span>
                <span className="toc-item-text">
                  <strong>{s.name}</strong>
                  <small>{s.badge}</small>
                </span>
                <span className="toc-page-pill">ص {toArabicDigits(s.page)}</span>
              </button>
            ))}

          {tab === 'duas' &&
            duaEntries.map((d, idx) => (
              <button
                key={d.id}
                type="button"
                className="toc-item-btn"
                onClick={() => {
                  onJumpToPage(d.page);
                  onClose();
                }}
              >
                <span className="toc-item-num">{toArabicDigits(idx + 1)}</span>
                <span className="toc-item-text">
                  <strong>{d.title}</strong>
                  <small>{d.badge}</small>
                </span>
                <span className="toc-page-pill">ص {toArabicDigits(d.page)}</span>
              </button>
            ))}
        </div>

        <footer className="toc-footer">
          <button
            type="button"
            id="btn-reset-all-counters"
            className="reset-all-btn"
            onClick={() => {
              onResetAllCounters();
              onClose();
            }}
          >
            <RotateCcw size={15} />
            <span>تَصْفِيرُ جَمِيعِ العَدَّادَاتِ لِجَلْسَةِ قِرَاءَةٍ جَدِيدَةٍ</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
