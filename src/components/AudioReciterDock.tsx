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
  Power,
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
  onDisableListening: () => void;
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
    onDisableListening,
    progressFillRef,
    onTogglePlay,
    onSkipNext,
    onSkipPrev,
  }) => {
    const [pickerOpen, setPickerOpen] = useState(false);

    const isDuaVoice = currentItem?.kind === 'dua_audio';
    const voiceHeaderLabel = isDuaVoice
      ? `${reciter.shortName} • نُطْقُ الأَدْعِيَةِ الفَصِيح`
      : reciter.shortName;

    return (
      <>
        <div
          className={`reciter-audio-dock ${isPlaying ? 'is-dock-playing' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="dock-progress-track" aria-hidden="true">
            <div ref={progressFillRef} className="dock-progress-fill" />
          </div>

          {/* Right: Sheikh Selector Pill */}
          <button
            type="button"
            id="btn-open-reciter-picker"
            className="dock-sheikh-btn"
            onClick={() => setPickerOpen(true)}
            title="اختيار القارئ وإعدادات تلاوة السور والأدعية"
          >
            <span className="sheikh-mic-badge">
              <Mic2 size={14} />
            </span>
            <span className="sheikh-meta">
              <span className="sheikh-name">{voiceHeaderLabel}</span>
              <span className="sheikh-now-playing">
                {currentItem ? currentItem.titleLabel : 'اضغط للتلاوة والأدعية المتزامنة ✦'}
              </span>
            </span>
          </button>

          {/* Center: Transport Controls */}
          <div className="dock-transport-group">
            <button
              type="button"
              id="btn-audio-prev"
              className="dock-icon-btn"
              onClick={onSkipPrev}
              title="المقطع السابق"
              aria-label="المقطع السابق"
            >
              <SkipForward size={15} />
            </button>

            <button
              type="button"
              id="btn-audio-play-pause"
              className={`dock-play-btn ${isPlaying ? 'playing' : ''}`}
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الرقية المتزامنة'}
            >
              {isLoadingAudio ? (
                <Loader2 size={17} className="spin-icon" />
              ) : isPlaying ? (
                <Pause size={17} />
              ) : (
                <Play size={17} />
              )}
              <span className="play-btn-label">{isPlaying ? 'إيقاف' : 'استماع'}</span>
            </button>

            <button
              type="button"
              id="btn-audio-next"
              className="dock-icon-btn"
              onClick={onSkipNext}
              title="المقطع التالي"
              aria-label="المقطع التالي"
            >
              <SkipBack size={15} />
            </button>
          </div>

          {/* Left: Repeat-by-Counter + Disable Listening Button */}
          <div className="dock-left-actions">
            <button
              type="button"
              id="btn-toggle-repeat-counter"
              className={`dock-mode-btn ${repeatByCounter ? 'is-active-mode' : ''}`}
              onClick={onToggleRepeatByCounter}
              title={
                repeatByCounter
                  ? 'التكرار التلقائي حسب عداد الرقية (مُفعّل)'
                  : 'تلاوة متصلة (اضغط لتفعيل تكرار العداد تلقائياً)'
              }
            >
              <Repeat size={13} />
              <span className="mode-btn-text">{repeatByCounter ? 'تكرار العداد' : '١× متصل'}</span>
            </button>

            <button
              type="button"
              id="btn-dock-disable-listening"
              className="dock-power-off-btn"
              onClick={onDisableListening}
              title="تعطيل وضع الاستماع وإخفاء المشغّل"
              aria-label="تعطيل وضع الاستماع"
            >
              <Power size={14} />
            </button>
          </div>
        </div>

        {/* Sheikh & Supplication Voice Settings Modal */}
        {pickerOpen && (
          <div
            className="toc-backdrop"
            onClick={() => setPickerOpen(false)}
            onPointerDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="اختيار قارئ الرقية الشرعية والأدعية"
          >
            <div className="toc-sheet reciter-sheet" onClick={(e) => e.stopPropagation()}>
              <header className="toc-header">
                <div className="toc-title-row">
                  <div className="toc-heading-group">
                    <Mic2 size={19} className="gold-icon" />
                    <h2>قُرَّاءُ الرُّقْيَةِ وَنُطْقُ الأَدْعِيَةِ</h2>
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
                    {includeDuas ? '✓ شامل السور والأدعية كاملةً بحذافيرها' : 'السور والآيات القرآنية فقط'}
                  </button>
                  <button
                    type="button"
                    className={`reciter-opt-chip ${repeatByCounter ? 'active' : ''}`}
                    onClick={onToggleRepeatByCounter}
                  >
                    {repeatByCounter ? '✓ تكرار تلقائي بعدد المرات (٧×)' : 'تلاوة متصلة (مرة واحدة)'}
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
