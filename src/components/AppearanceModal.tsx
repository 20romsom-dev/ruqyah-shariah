import React from 'react';
import {
  X,
  Palette,
  Sparkles,
  Plus,
  Minus,
  Columns2,
  FileText,
  Volume2,
  VolumeX,
  BookOpen,
  Download,
  Check,
} from 'lucide-react';
import {
  BOOK_THEMES,
  FLIP_STYLES,
  type BookThemeId,
  type FlipStyleId,
} from '../data/themes';
import { toArabicDigits } from '../utils/arabicNumerals';

export type ReadingLayoutMode = 'book' | 'essence';

interface AppearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  readingLayout: ReadingLayoutMode;
  onSelectReadingLayout: (mode: ReadingLayoutMode) => void;
  themeId: BookThemeId;
  onSelectTheme: (id: BookThemeId) => void;
  flipStyle: FlipStyleId;
  onSelectFlipStyle: (id: FlipStyleId) => void;
  fontScale: number;
  onChangeFontScale: (next: number) => void;
  isTwoPage: boolean;
  onToggleSpread: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  canGoCover: boolean;
  onGoCover: () => void;
  hasInstallPrompt: boolean;
  onInstallPwa: () => void;
}

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  isOpen,
  onClose,
  readingLayout,
  onSelectReadingLayout,
  themeId,
  onSelectTheme,
  flipStyle,
  onSelectFlipStyle,
  fontScale,
  onChangeFontScale,
  isTwoPage,
  onToggleSpread,
  soundOn,
  onToggleSound,
  canGoCover,
  onGoCover,
  hasInstallPrompt,
  onInstallPwa,
}) => {
  if (!isOpen) return null;

  const fontPct = toArabicDigits(Math.round(fontScale * 100));

  return (
    <div
      className="modal-backdrop-scrim"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات التصميمات والمظهر والحركة"
    >
      <div
        className="appearance-sheet"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="appearance-header">
          <div className="appearance-title-wrap">
            <Palette size={18} className="appearance-title-icon" />
            <h3>التَّصْمِيمَاتُ وَالمَظْهَرُ</h3>
          </div>
          <button
            type="button"
            id="btn-close-appearance"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={17} />
          </button>
        </div>

        <div className="appearance-body">
          {/* Reading Layout Mode Section: Book vs Pure Direct Essence */}
          <section className="appearance-section">
            <div className="appearance-section-label">
              <BookOpen size={14} />
              <span>نِظَامُ العَرْضِ وَالتَّصْمِيمِ (الكِتَابُ أَمْ الجَوْهَرُ المُبَاشِرُ)</span>
            </div>
            <div className="flip-style-grid">
              <button
                type="button"
                id="btn-layout-essence"
                className={`flip-style-card ${readingLayout === 'essence' ? 'is-active' : ''}`}
                onClick={() => onSelectReadingLayout('essence')}
              >
                <div className="flip-style-top">
                  <span className="flip-style-name">✦ الجَوْهَرُ المُبَاشِرُ (فِي الصَّمِيمِ)</span>
                  {readingLayout === 'essence' && <Check size={14} className="flip-check-icon" />}
                </div>
                <span className="flip-style-sub">
                  القرآن والأدعية والأذكار فقط مباشرةً بدون صور ولا مقدمات ولا تفاصيل زائدة — لجميع الرقى والأذكار والأربعين.
                </span>
              </button>

              <button
                type="button"
                id="btn-layout-book"
                className={`flip-style-card ${readingLayout === 'book' ? 'is-active' : ''}`}
                onClick={() => onSelectReadingLayout('book')}
              >
                <div className="flip-style-top">
                  <span className="flip-style-name">📖 نِظَامُ الكِتَابِ المُصَوَّرِ</span>
                  {readingLayout === 'book' && <Check size={14} className="flip-check-icon" />}
                </div>
                <span className="flip-style-sub">
                  تصميم الكتاب الكامل بالغلاف واللوحات الفنية والمقدمات وتقليب الصفحات ثلاثي الأبعاد.
                </span>
              </button>
            </div>
          </section>

          {/* Themes Section */}
          <section className="appearance-section">
            <div className="appearance-section-label">
              <Palette size={14} />
              <span>اخْتَرْ ثِيمَ التَّطْبِيقِ وَالقِرَاءَةِ ({toArabicDigits(BOOK_THEMES.length)} ثيمات)</span>
            </div>
            <div className="theme-grid">
              {BOOK_THEMES.map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    id={`btn-theme-${t.id}`}
                    className={`theme-card ${active ? 'is-active' : ''}`}
                    onClick={() => onSelectTheme(t.id)}
                  >
                    <span
                      className="theme-swatch"
                      style={{ background: t.swatchBg }}
                    >
                      <span
                        className="theme-swatch-paper"
                        style={{
                          background: t.swatchPaper,
                          borderColor: t.swatchAccent,
                        }}
                      />
                      {t.badge && !active && (
                        <span className="theme-new-pill">{t.badge}</span>
                      )}
                      {active && (
                        <span className="theme-check-badge">
                          <Check size={11} />
                        </span>
                      )}
                    </span>
                    <span className="theme-card-name">{t.name}</span>
                    <span className="theme-card-sub">{t.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Flip Style Section */}
          <section className="appearance-section">
            <div className="appearance-section-label">
              <Sparkles size={14} />
              <span>طَرِيقَةُ حَرَكَةِ التَّقْلِيبِ</span>
            </div>
            <div className="flip-style-grid">
              {FLIP_STYLES.map((f) => {
                const active = f.id === flipStyle;
                return (
                  <button
                    key={f.id}
                    type="button"
                    id={`btn-flip-${f.id}`}
                    className={`flip-style-card ${active ? 'is-active' : ''}`}
                    onClick={() => onSelectFlipStyle(f.id)}
                  >
                    <div className="flip-style-top">
                      <span className="flip-style-name">{f.name}</span>
                      {active && <Check size={14} className="flip-check-icon" />}
                    </div>
                    <span className="flip-style-sub">{f.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Reading Controls Section */}
          <section className="appearance-section">
            <div className="appearance-section-label">
              <span>خِيَارَاتُ القِرَاءَةِ السَّرِيعَةُ</span>
            </div>

            <div className="appearance-controls-row">
              <div className="appearance-font-box">
                <span className="control-label">حَجْمُ الخَطِّ</span>
                <div className="appearance-font-stepper">
                  <button
                    type="button"
                    id="btn-modal-font-dec"
                    className="stepper-btn"
                    onClick={() =>
                      onChangeFontScale(
                        Math.max(0.84, Number((fontScale - 0.08).toFixed(2)))
                      )
                    }
                    aria-label="تصغير الخط"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="stepper-val">{fontPct}٪</span>
                  <button
                    type="button"
                    id="btn-modal-font-inc"
                    className="stepper-btn"
                    onClick={() =>
                      onChangeFontScale(
                        Math.min(1.22, Number((fontScale + 0.08).toFixed(2)))
                      )
                    }
                    aria-label="تكبير الخط"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="appearance-quick-actions">
                <button
                  type="button"
                  id="btn-modal-spread"
                  className={`quick-action-pill ${isTwoPage ? 'is-on' : ''}`}
                  onClick={onToggleSpread}
                >
                  {isTwoPage ? <FileText size={14} /> : <Columns2 size={14} />}
                  <span>{isTwoPage ? 'صَفْحَة وَاحِدَة' : 'صَفْحَتَانِ'}</span>
                </button>

                <button
                  type="button"
                  id="btn-modal-sound"
                  className={`quick-action-pill ${soundOn ? 'is-on' : ''}`}
                  onClick={onToggleSound}
                >
                  {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  <span>{soundOn ? 'صَوْتُ الوَرَقِ: مُفَعَّل' : 'صَوْتُ الوَرَقِ: صَامِت'}</span>
                </button>

                {canGoCover && (
                  <button
                    type="button"
                    id="btn-modal-cover"
                    className="quick-action-pill"
                    onClick={() => {
                      onGoCover();
                      onClose();
                    }}
                  >
                    <BookOpen size={14} />
                    <span>العَوْدَةُ لِلْغِلَافِ</span>
                  </button>
                )}

                {hasInstallPrompt ? (
                  <button
                    type="button"
                    className="quick-action-pill is-accent"
                    onClick={() => {
                      onInstallPwa();
                      onClose();
                    }}
                  >
                    <Download size={14} />
                    <span>تَثْبِيتُ التَّطْبِيقِ</span>
                  </button>
                ) : (
                  <a
                    href="/downloads/Ruqyah-Shariah-v10.apk"
                    download="Ruqyah-Shariah-v10.apk"
                    className="quick-action-pill is-accent"
                  >
                    <Download size={14} />
                    <span>تَحْمِيلُ APK</span>
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
