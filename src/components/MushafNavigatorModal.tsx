import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  BookOpen,
  Layers,
  Grid,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  searchFullMushaf,
  type BuiltMushafIndex,
  type MushafAyahEntry,
} from '../utils/mushafTypes';
import { toArabicDigits } from '../utils/arabicNumerals';

interface MushafNavigatorModalProps {
  open: boolean;
  initialTab?: 'surahs' | 'juz' | 'hizb' | 'search';
  onClose: () => void;
  mushafIndex: BuiltMushafIndex;
  cachedSurahsSet: Set<number>;
  onJumpToMushafPage: (page1to604: number) => void;
  onJumpToAyah: (ayah: MushafAyahEntry) => void;
  onJumpAndPlayAyah: (ayah: MushafAyahEntry) => void;
}

export const MushafNavigatorModal: React.FC<MushafNavigatorModalProps> = ({
  open,
  initialTab = 'surahs',
  onClose,
  mushafIndex,
  cachedSurahsSet,
  onJumpToMushafPage,
  onJumpToAyah,
  onJumpAndPlayAyah,
}) => {
  const [tab, setTab] = useState<'surahs' | 'juz' | 'hizb' | 'search'>(initialTab);
  const [query, setQuery] = useState<string>('');
  const [surahFilter, setSurahFilter] = useState<string>('');

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const searchResults = useMemo(() => {
    if (!open || tab !== 'search') {
      return { Surahs: [], Ayahs: [], wordCompletions: [] };
    }
    return searchFullMushaf(mushafIndex, query, 50);
  }, [open, tab, mushafIndex, query]);

  const filteredSurahs = useMemo(() => {
    if (!surahFilter.trim()) return mushafIndex.surahs;
    const res = searchFullMushaf(mushafIndex, surahFilter, 0);
    return res.Surahs.length > 0 ? res.Surahs : mushafIndex.surahs;
  }, [mushafIndex, surahFilter]);

  if (!open) return null;

  return (
    <div
      className="toc-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="فهرس وبحث القرآن الكريم"
    >
      <div className="toc-sheet mushaf-nav-sheet" onClick={(e) => e.stopPropagation()} dir="rtl">
        <header className="toc-header">
          <div className="toc-title-row">
            <div className="toc-heading-group">
              <BookOpen size={19} className="gold-icon" />
              <h2>فِهْرِسُ وَبَحْثُ القُرْآنِ الكَرِيمِ</h2>
            </div>
            <button
              type="button"
              id="btn-close-mushaf-nav"
              className="toc-close-btn"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <X size={19} />
            </button>
          </div>

          <div className="toc-tabs mushaf-4-tabs">
            <button
              type="button"
              id="tab-mushaf-surahs"
              className={`toc-tab ${tab === 'surahs' ? 'active' : ''}`}
              onClick={() => setTab('surahs')}
            >
              <BookOpen size={13} /> السُّوَرُ (١١٤)
            </button>
            <button
              type="button"
              id="tab-mushaf-juz"
              className={`toc-tab ${tab === 'juz' ? 'active' : ''}`}
              onClick={() => setTab('juz')}
            >
              <Layers size={13} /> الأَجْزَاءُ (٣٠)
            </button>
            <button
              type="button"
              id="tab-mushaf-hizb"
              className={`toc-tab ${tab === 'hizb' ? 'active' : ''}`}
              onClick={() => setTab('hizb')}
            >
              <Grid size={13} /> الأَحْزَابُ (٦٠)
            </button>
            <button
              type="button"
              id="tab-mushaf-search"
              className={`toc-tab ${tab === 'search' ? 'active' : ''}`}
              onClick={() => setTab('search')}
            >
              <Search size={13} /> البَحْثُ الشَّامِلُ
            </button>
          </div>
        </header>

        {/* TAB 1: ALL 114 SURAHS */}
        {tab === 'surahs' && (
          <div className="toc-list-body">
            <div className="mushaf-inline-filter-box">
              <Search size={15} className="search-box-icon" />
              <input
                type="text"
                value={surahFilter}
                onChange={(e) => setSurahFilter(e.target.value)}
                placeholder="تصفية سريعة باسم السورة أو رقمها..."
                className="mushaf-search-input"
              />
              {surahFilter && (
                <button
                  type="button"
                  className="clear-search-mini"
                  onClick={() => setSurahFilter('')}
                >
                  مسح
                </button>
              )}
            </div>

            {filteredSurahs.map((s) => {
              const isOfflineReady = cachedSurahsSet.has(s.n);
              return (
                <button
                  key={s.n}
                  type="button"
                  id={`btn-jump-surah-${s.n}`}
                  className="toc-item-btn"
                  onClick={() => {
                    const firstAyah = mushafIndex.flatAyahs.find(
                      (a) => a.surahNumber === s.n && a.ayahNumber === 1
                    );
                    if (firstAyah) {
                      onJumpToAyah(firstAyah);
                    } else {
                      onJumpToMushafPage(s.pg);
                    }
                    onClose();
                  }}
                >
                  <span className="toc-item-num">{toArabicDigits(s.n)}</span>
                  <span className="toc-item-text">
                    <strong>
                      {s.ar}{' '}
                      {isOfflineReady && (
                        <span className="offline-saved-dot" title="محمّلة للاستماع بدون إنترنت">
                          ✓ أوفلاين
                        </span>
                      )}
                    </strong>
                    <small>
                      {s.rev === 'M' || s.rev === 'Meccan' || s.rev === 'مكية' ? 'مكية' : 'مدنية'} • {toArabicDigits(s.cnt)} آية • الجزء {toArabicDigits(s.jz)} • الحزب {toArabicDigits(s.hz)}
                    </small>
                  </span>
                  <span className="toc-page-pill">ص {toArabicDigits(s.pg)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 2: ALL 30 JUZ (الأجزاء الثلاثون) */}
        {tab === 'juz' && (
          <div className="toc-list-body">
            {mushafIndex.juzList.map((j) => (
              <button
                key={j.juz}
                type="button"
                id={`btn-jump-juz-${j.juz}`}
                className="toc-item-btn"
                onClick={() => {
                  onJumpToMushafPage(j.startPage);
                  onClose();
                }}
              >
                <span className="toc-item-num">{toArabicDigits(j.juz)}</span>
                <span className="toc-item-text">
                  <strong>الجُزْءُ {toArabicDigits(j.juz)}</strong>
                  <small>
                    يبدأ من {j.firstSurahName} (آية {toArabicDigits(j.firstAyahNum)}): ﴿{j.firstSnippet}...﴾
                  </small>
                </span>
                <span className="toc-page-pill">ص {toArabicDigits(j.startPage)}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB 3: ALL 60 HIZB (الأحزاب الستون) */}
        {tab === 'hizb' && (
          <div className="toc-list-body">
            {mushafIndex.hizbList.map((h) => (
              <button
                key={h.hizb}
                type="button"
                id={`btn-jump-hizb-${h.hizb}`}
                className="toc-item-btn"
                onClick={() => {
                  onJumpToMushafPage(h.startPage);
                  onClose();
                }}
              >
                <span className="toc-item-num">{toArabicDigits(h.hizb)}</span>
                <span className="toc-item-text">
                  <strong>
                    الحِزْبُ {toArabicDigits(h.hizb)} <span className="muted-juz-tag">(الجزء {toArabicDigits(h.juz)})</span>
                  </strong>
                  <small>
                    {h.firstSurahName} (آية {toArabicDigits(h.firstAyahNum)}): ﴿{h.firstSnippet}...﴾
                  </small>
                </span>
                <span className="toc-page-pill">ص {toArabicDigits(h.startPage)}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB 4: INSTANT AUTOCOMPLETE SEARCH (Surah / Ayah / Partial Word) */}
        {tab === 'search' && (
          <div className="toc-list-body">
            <div className="mushaf-inline-filter-box is-prominent-search">
              <Search size={16} className="search-box-icon" />
              <input
                type="text"
                id="input-mushaf-search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم السورة، أو جزء من آية، أو كلمة (مثل: الكهف ١٠، الكرسي، ٢:٢٥٥)..."
                className="mushaf-search-input"
              />
              {query && (
                <button
                  type="button"
                  className="clear-search-mini"
                  onClick={() => setQuery('')}
                >
                  مسح
                </button>
              )}
            </div>

            {searchResults.wordCompletions.length > 0 && (
              <div className="autocomplete-chips-row">
                <span className="autocomplete-hint">
                  <Sparkles size={12} /> إكمال تلقائي:
                </span>
                {searchResults.wordCompletions.map((comp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="autocomplete-chip"
                    onClick={() => {
                      const parts = query.trim().split(/\s+/);
                      parts[parts.length - 1] = comp;
                      setQuery(parts.join(' '));
                    }}
                  >
                    {comp}
                  </button>
                ))}
              </div>
            )}

            {!query.trim() && (
              <div className="search-quick-starters">
                <p className="search-starter-title">أمثلة سريعة للبحث في المصحف الكامل:</p>
                <div className="starter-pills">
                  {[
                    'آية الكرسي',
                    'الكهف 10',
                    'وننزل من القرآن ما هو شفاء',
                    'سورة الكهف',
                    'سورة يس',
                    'قل أعوذ برب الفلق',
                    'ألا بذكر الله تطمئن القلوب',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className="autocomplete-chip"
                      onClick={() =>
                        setQuery(sample === 'آية الكرسي' ? '2:255' : sample)
                      }
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Matched Surahs */}
            {searchResults.Surahs.length > 0 && (
              <div className="search-group-section">
                <div className="search-group-header">
                  السُّوَرُ المُطَابِقَةُ ({toArabicDigits(searchResults.Surahs.length)})
                </div>
                {searchResults.Surahs.map((s) => (
                  <button
                    key={`sr_s_${s.n}`}
                    type="button"
                    className="toc-item-btn"
                    onClick={() => {
                      const firstAyah = mushafIndex.flatAyahs.find(
                        (a) => a.surahNumber === s.n && a.ayahNumber === 1
                      );
                      if (firstAyah) {
                        onJumpToAyah(firstAyah);
                      } else {
                        onJumpToMushafPage(s.pg);
                      }
                      onClose();
                    }}
                  >
                    <span className="toc-item-num">{toArabicDigits(s.n)}</span>
                    <span className="toc-item-text">
                      <strong>{s.ar}</strong>
                      <small>
                        {s.rev === 'M' || s.rev === 'Meccan' || s.rev === 'مكية' ? 'مكية' : 'مدنية'} • {toArabicDigits(s.cnt)} آية • الجزء {toArabicDigits(s.jz)}
                      </small>
                    </span>
                    <span className="toc-page-pill">ص {toArabicDigits(s.pg)}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Matched Ayahs */}
            {searchResults.Ayahs.length > 0 && (
              <div className="search-group-section">
                <div className="search-group-header">
                  الآيَاتُ ذَاتُ الصِّلَةِ ({toArabicDigits(searchResults.Ayahs.length)})
                </div>
                {searchResults.Ayahs.map((a) => (
                  <div
                    key={`sr_a_${a.surahNumber}_${a.ayahNumber}`}
                    className="mushaf-search-ayah-card"
                  >
                    <div className="search-ayah-top">
                      <span className="search-ayah-ref">
                        {a.surahName} • الآية {toArabicDigits(a.ayahNumber)}
                      </span>
                      <span className="search-ayah-loc">
                        ص {toArabicDigits(a.page)} • جزء {toArabicDigits(a.juz)}
                      </span>
                    </div>
                    <p
                      className="search-ayah-snippet"
                      onClick={() => {
                        onJumpToAyah(a);
                        onClose();
                      }}
                    >
                      {a.text} ﴿{toArabicDigits(a.ayahNumber)}﴾
                    </p>
                    <div className="search-ayah-actions">
                      <button
                        type="button"
                        className="search-go-btn"
                        onClick={() => {
                          onJumpToAyah(a);
                          onClose();
                        }}
                      >
                        <BookOpen size={13} /> انتقال للآية في الصفحة
                      </button>
                      <button
                        type="button"
                        className="search-play-btn"
                        onClick={() => {
                          onJumpAndPlayAyah(a);
                          onClose();
                        }}
                      >
                        <Play size={13} /> تلاوة الآية فوراً
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {query.trim() &&
              searchResults.Surahs.length === 0 &&
              searchResults.Ayahs.length === 0 && (
                <div className="empty-search-state">
                  لا توجد نتائج مطابقة لـ «{query}» — جرّب كتابة كلمة أو جزء من الآية بدون همزات.
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
};
