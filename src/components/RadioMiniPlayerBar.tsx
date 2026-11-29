import React from 'react';
import { Play, Square, SkipBack, SkipForward, Radio, X } from 'lucide-react';
import { quranRadioController, useQuranRadio } from '../utils/quranRadioController';

interface RadioMiniPlayerBarProps {
  onOpenFullRadio: () => void;
  variant?: 'dashboard' | 'floating';
}

export const RadioMiniPlayerBar: React.FC<RadioMiniPlayerBarProps> = ({
  onOpenFullRadio,
  variant = 'floating',
}) => {
  const { station, status } = useQuranRadio();
  const isPlaying = status === 'playing';
  const isConnecting = status === 'connecting';
  const isActive = isPlaying || isConnecting;

  if (variant === 'floating' && !isActive) {
    return null;
  }

  return (
    <div
      className={`radio-mini-bar is-${variant} ${isPlaying ? 'is-live' : ''}`}
      dir="rtl"
      role="region"
      aria-label="مشغّل إذاعة القرآن الكريم المباشرة"
    >
      <button
        type="button"
        className="radio-mini-main"
        onClick={onOpenFullRadio}
        title="فتح شاشة إذاعة القرآن الكريم"
      >
        <div className="radio-mini-art-wrap">
          <img
            src="/art/icon-quran-radio.webp"
            alt="إذاعة القرآن الكريم"
            className="radio-mini-art"
          />
          {isPlaying && <span className="radio-mini-live-ring" aria-hidden="true" />}
        </div>

        <div className="radio-mini-meta">
          <div className="radio-mini-status-row">
            <span className={`radio-mini-dot ${isPlaying ? 'is-on' : ''}`} />
            <span>
              {isPlaying
                ? 'بث مباشر الآن • LIVE'
                : isConnecting
                ? 'جاري الاتصال بالبث...'
                : 'إذاعة القرآن الكريم • مباشر'}
            </span>
          </div>
          <strong className="radio-mini-title">{station.name}</strong>
          {variant === 'dashboard' && (
            <span className="radio-mini-sub">{station.location}</span>
          )}
        </div>
      </button>

      <div className="radio-mini-actions">
        <button
          type="button"
          className="radio-mini-icon-btn"
          onClick={() => quranRadioController.prev()}
          aria-label="الإذاعة السابقة"
          title="الإذاعة السابقة"
        >
          <SkipForward size={16} />
        </button>

        <button
          type="button"
          className={`radio-mini-play-btn ${isActive ? 'is-stop' : 'is-play'}`}
          onClick={() => quranRadioController.togglePlay()}
          aria-label={isActive ? 'إيقاف الراديو' : 'تشغيل الراديو'}
          title={isActive ? 'إيقاف البث' : 'تشغيل البث المباشر'}
        >
          {isActive ? <Square size={15} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>

        <button
          type="button"
          className="radio-mini-icon-btn"
          onClick={() => quranRadioController.next()}
          aria-label="الإذاعة التالية"
          title="الإذاعة التالية"
        >
          <SkipBack size={16} />
        </button>

        {variant === 'floating' ? (
          <button
            type="button"
            className="radio-mini-icon-btn is-close"
            onClick={() => quranRadioController.stop(true)}
            aria-label="إغلاق الراديو"
            title="إغلاق الراديو"
          >
            <X size={15} />
          </button>
        ) : (
          <button
            type="button"
            className="radio-mini-icon-btn"
            onClick={onOpenFullRadio}
            aria-label="كل القنوات"
            title="كل القنوات"
          >
            <Radio size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
