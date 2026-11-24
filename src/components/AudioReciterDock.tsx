import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Mic2,
  Check,
  Loader2,
  X,
  Sparkles,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import type { ReciterInfo } from '../data/reciters';
import type { RecitationQueueItem } from '../utils/recitationQueue';

interface AudioReciterDockProps {
  reciter: ReciterInfo;
  onChangeReciter: (id: string) => void;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  currentItem: RecitationQueueItem | null;
  repeatByCounter: boolean;
  onToggleRepeatByCounter: () => void;
  includeDuas: boolean;
  onToggleIncludeDuas: () => void;
  progressFillRef: React.RefObject<HTMLDivElement | null>;
  onTogglePlay: () => void;
  onSkipNext: () => void;
  onSkipPrev: () => void;
}

export const AudioReciterDock: React.FC<AudioReciterDockProps> = React.memo(
  ({
    reciter,
    onChangeReciter,
    isPlaying,
    isLoadingAudio,
    currentItem,
    repeatByCounter,
    onToggleRepeatByCounter,
    includeDuas,
    onToggleIncludeDuas,
    progressFillRef,
    onTogglePlay,
    onSkipNext,
    onSkipPrev,
  }) => {
    const [pickerOpen, setPickerOpen] = useState(false);

    return (
      <>
        <div
          className={`reciter-audio-dock ${isPlaying ? 'is-dock-playing' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Synchronized Live Progress Hairline */}
          <div className="dock-progress-track" aria-hidden="true">
            <div ref={progressFillRef} className="dock-progress-fill" />
          </div>

          {/* Right: Sheikh Selector Pill */}
          <button
            type="button"
            id="btn-open-reciter-picker"
            className="dock-sheikh-btn"
            onClick={() => setPickerOpen(true)}
            title="اختيار القارئ / الشيخ"
          >
            <span className="sheikh-mic-badge">
              <Mic2 size={14} />
            </span>
            <span className="sheikh-meta">
              <span className="sheikh-name">{reciter.shortName}</span>
              <span className="sheikh-now-playing">
                {currentItem ? currentItem.titleLabel : 'اضغط للتلاوة المتزامنة ✦'}
              </span>
            </span>
          </button>

          {/* Center: Play / Pause / Skip Controls */}
          <div className="dock-transport-group">
            <button
              type="button"
              id="btn-audio-prev"
              className="dock-icon-btn"
              onClick={onSkipPrev}
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <SkipForward size={15} />
            </button>

            <button
              type="button"
              id="btn-audio-play-pause"
              className={`dock-play-btn ${isPlaying ? 'playing' : ''}`}
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'استماع للرقية'}
            >
              {isLoadingAudio ? (
                <Loader2 size={18} className="spin-icon" />
              ) : isPlaying ? (
                <Pause size={18} />
              ) : (
                <Play size={18} />
              )}
              <span className="play-btn-label">{isPlaying ? 'إيقاف' : 'استماع'}</span>
            </button>

            <button
              type="button"
              id="btn-audio-next"
              className="dock-icon-btn"
              onClick={onSkipNext}
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <SkipBack size={15} />
            </button>
          </div>

          {/* Left: Repeat-by-Counter Mode Toggle */}
          <button
            type="button"
            id="btn-toggle-repeat-counter"
            className={`dock-mode-btn ${repeatByCounter ? 'is-active-mode' : ''}`}
            onClick={onToggleRepeatByCounter}
            title={
              repeatByCounter
                ? 'التكرار التلقائي حسب عداد الرقية (مُفعّل)'
                : 'تلاوة متصلة بدون تكرار الآية (اضغط لتفعيل تكرار العداد)'
            }
          >
            <Repeat size={14} />
            <span className="mode-btn-text">{repeatByCounter ? 'تكرار العداد' : '١× متصل'}</span>
          </button>
        </div>

        {/* Sheikh Picker Modal */}
        {pickerOpen && (
          <div
            className="toc-backdrop"
            onClick={() => setPickerOpen(false)}
            onPointerDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="اختيار قارئ الرقية الشرعية"
          >
            <div className="toc-sheet reciter-sheet" onClick={(e) => e.stopPropagation()}>
              <header className="toc-header">
                <div className="toc-title-row">
                  <div className="toc-heading-group">
                    <Mic2 size={19} className="gold-icon" />
                    <h2>اخْتَرْ قَارِئَ الرُّقْيَةِ الشَّرْعِيَّةِ</h2>
                  </div>
                  <button
                    type="button"
                    id="btn-close-reciter-picker"
                    className="toc-close-btn"
                    onClick={() => setPickerOpen(false)}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="reciter-options-bar">
                  <button
                    type="button"
                    className={`reciter-opt-chip ${includeDuas ? 'active' : ''}`}
                    onClick={onToggleIncludeDuas}
                  >
                    {includeDuas ? '✓ شامل السور والأدعية' : 'السور والآيات القرآنية فقط'}
                  </button>
                  <button
                    type="button"
                    className={`reciter-opt-chip ${repeatByCounter ? 'active' : ''}`}
                    onClick={onToggleRepeatByCounter}
                  >
                    {repeatByCounter ? '✓ تكرار تلقائي بعدد المرات (٧×)' : 'قراءة السورة مرة واحدة متصلة'}
                  </button>
                </div>
              </header>

              <div className="toc-list-body">
                {RECITERS.map((r) => {
                  const selected = r.id === reciter.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      className={`toc-item-btn reciter-row ${selected ? 'is-selected-reciter' : ''}`}
                      onClick={() => {
                        onChangeReciter(r.id);
                        setPickerOpen(false);
                      }}
                    >
                      <span className="toc-item-num">
                        {selected ? <Check size={15} /> : <Mic2 size={14} />}
                      </span>
                      <span className="toc-item-text">
                        <strong>{r.name}</strong>
                        <small>{r.styleLabel}</small>
                      </span>
                      {r.ruqyahFeatured && (
                        <span className="ruqyah-star-pill">
                          <Sparkles size={11} /> للرقية
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
);
