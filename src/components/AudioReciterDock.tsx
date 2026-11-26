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
  Gauge,
  Cpu,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import type { ReciterInfo } from '../data/reciters';
import type { RecitationQueueItem } from '../utils/recitationQueue';
import type { AdvancedTtsMode } from '../utils/advancedTtsEngine';
import { toArabicDigits } from '../utils/arabicNumerals';

interface AudioReciterDockProps {
  reciter: ReciterInfo;
  onChangeReciter: (id: string) => void;
  ttsMode: AdvancedTtsMode;
  onChangeTtsMode: (mode: AdvancedTtsMode) => void;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  onCyclePlaybackRate: () => void;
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

const SPEED_OPTIONS = [0.85, 1.0, 1.15, 1.3];

export const AudioReciterDock: React.FC<AudioReciterDockProps> = React.memo(
  ({
    reciter,
    onChangeReciter,
    ttsMode,
    onChangeTtsMode,
    playbackRate,
    onChangePlaybackRate,
    onCyclePlaybackRate,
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

    const isGhareebClip = currentItem?.clipStartSec !== undefined;
    const isDuaVoice = currentItem?.kind === 'dua_audio';
    const voiceHeaderLabel = isGhareebClip
      ? 'الشَّيْخُ الغَرِيبُ المَوْصِلِيُّ • التَّسْجِيلُ الأَصْلِيُّ'
      : ttsMode === 'device_tts'
      ? 'النُّطْقُ الذَّكِيُّ لِلنِّظَامِ (TTS مُبَاشِر)'
      : isDuaVoice
      ? 'النُّطْقُ العَصَبِيُّ الفَصِيحُ المُتَقَدِّم (Neural TTS)'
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

          {/* Right: Sheikh & Advanced TTS Selector Pill */}
          <button
            type="button"
            id="btn-open-reciter-picker"
            className="dock-sheikh-btn"
            onClick={() => setPickerOpen(true)}
            title="إعدادات النطق الصوتي المتقدم (TTS) واختيار القارئ"
          >
            <span className="sheikh-mic-badge">
              {ttsMode === 'device_tts' ? <Cpu size={14} /> : <Mic2 size={14} />}
            </span>
            <span className="sheikh-meta">
              <span className="sheikh-name">{voiceHeaderLabel}</span>
              <span className="sheikh-now-playing">
                {currentItem ? currentItem.titleLabel : 'اضغط للتشغيل أو إعدادات النطق المتقدم TTS ✦'}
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
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل النطق والتلاوة المتزامنة'}
            >
              {isLoadingAudio ? (
                <Loader2 size={17} className="spin-icon" />
              ) : isPlaying ? (
                <Pause size={17} />
              ) : (
                <Play size={17} />
              )}
              <span className="play-btn-label">{isPlaying ? 'إيقاف' : 'تَشْغِيل TTS'}</span>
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

          {/* Left: Speed Pill + Repeat-by-Counter + Disable TTS/Listening Button */}
          <div className="dock-left-actions">
            <button
              type="button"
              id="btn-dock-tts-speed"
              className={`dock-mode-btn ${playbackRate !== 1 ? 'is-active-mode' : ''}`}
              onClick={onCyclePlaybackRate}
              title="سرعة النطق الصوتي المتقدم (TTS)"
            >
              <Gauge size={13} />
              <span className="mode-btn-text">{toArabicDigits(playbackRate)}×</span>
            </button>

            <button
              type="button"
              id="btn-toggle-repeat-counter"
              className={`dock-mode-btn ${repeatByCounter ? 'is-active-mode' : ''}`}
              onClick={onToggleRepeatByCounter}
              title={
                repeatByCounter
                  ? 'التكرار التلقائي حسب العداد (مُفعّل)'
                  : 'قراءة متصلة (اضغط لتفعيل تكرار العداد تلقائياً)'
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
              title="إيقاف النطق الصوتي المتقدم (TTS) والانتقال للقراءة الصامتة"
              aria-label="إيقاف النطق الصوتي المتقدم"
            >
              <Power size={14} />
            </button>
          </div>
        </div>

        {/* Advanced TTS & Sheikh Voice Settings Modal */}
        {pickerOpen && (
          <div
            className="toc-backdrop"
            onClick={() => setPickerOpen(false)}
            onPointerDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="محرك النطق الصوتي المتقدم TTS وقراء القرآن"
          >
            <div className="toc-sheet reciter-sheet" onClick={(e) => e.stopPropagation()}>
              <header className="toc-header">
                <div className="toc-title-row">
                  <div className="toc-heading-group">
                    <Mic2 size={19} className="gold-icon" />
                    <h2>النُّطْقُ الصَّوْتِيُّ المُتَقَدِّمُ (TTS) وَالقُرَّاءُ</h2>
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

                {/* Advanced TTS Engine Mode Selector */}
                <div className="tts-advanced-panel">
                  <div className="tts-panel-label">مُحَرِّكُ النُّطْقِ الصَّوْتِيِّ المُتَقَدِّم (Text-to-Speech):</div>
                  <div className="reciter-options-bar">
                    <button
                      type="button"
                      id="btn-tts-mode-neural"
                      className={`reciter-opt-chip ${ttsMode === 'neural_hd' ? 'active' : ''}`}
                      onClick={() => onChangeTtsMode('neural_hd')}
                    >
                      <Sparkles size={12} />
                      <span>الصَّوْتُ العَصَبِيُّ الفَصِيحُ المُدْمَج (بِدُونِ إِنْتَرْنِت)</span>
                    </button>
                    <button
                      type="button"
                      id="btn-tts-mode-device"
                      className={`reciter-opt-chip ${ttsMode === 'device_tts' ? 'active' : ''}`}
                      onClick={() => onChangeTtsMode('device_tts')}
                    >
                      <Cpu size={12} />
                      <span>مُحَرِّكُ نُطْقِ الجِهَازِ المُبَاشِر (Android / Web TTS)</span>
                    </button>
                  </div>

                  <div className="tts-speed-row">
                    <span className="tts-speed-caption">سُرْعَةُ القِرَاءَةِ الصَّوْتِيَّةِ:</span>
                    <div className="tts-speed-pills">
                      {SPEED_OPTIONS.map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          className={`reciter-opt-chip speed-pill ${
                            Math.abs(playbackRate - sp) < 0.03 ? 'active' : ''
                          }`}
                          onClick={() => onChangePlaybackRate(sp)}
                        >
                          {toArabicDigits(sp)}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="reciter-options-bar">
                  <button
                    type="button"
                    className={`reciter-opt-chip ${includeDuas ? 'active' : ''}`}
                    onClick={onToggleIncludeDuas}
                  >
                    {includeDuas
                      ? '✓ نُطق الأحاديث والأدعية والآيات كاملةً'
                      : 'تلاوة السور والآيات القرآنية فقط'}
                  </button>
                  <button
                    type="button"
                    className={`reciter-opt-chip ${repeatByCounter ? 'active' : ''}`}
                    onClick={onToggleRepeatByCounter}
                  >
                    {repeatByCounter ? '✓ تكرار تلقائي بعدد المرات' : 'قراءة متصلة (مرة واحدة)'}
                  </button>
                  <button
                    type="button"
                    id="btn-sheet-disable-tts"
                    className="reciter-opt-chip danger-chip"
                    onClick={() => {
                      setPickerOpen(false);
                      onDisableListening();
                    }}
                  >
                    <Power size={12} /> إيقاف الـ TTS (قراءة صامتة)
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
                        <small>{r.styleLabel} (لتلاوة الآيات القرآنية)</small>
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
