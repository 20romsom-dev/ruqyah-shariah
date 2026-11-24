import React, { useState } from 'react';
import { RotateCcw, Check, Sparkles } from 'lucide-react';
import { toArabicDigits, formatRepetitionLabel } from '../utils/arabicNumerals';
import { soundEngine } from '../utils/soundEngine';

interface TapCountdownProps {
  id: string;
  target: number;
  unit?: 'مرات' | 'يوماً';
  label: string;
  remaining: number;
  onDecrement: (id: string, target: number) => void;
  onReset: (id: string, target: number) => void;
}

export const TapCountdown: React.FC<TapCountdownProps> = ({
  id,
  target,
  unit = 'مرات',
  label,
  remaining,
  onDecrement,
  onReset,
}) => {
  const [pulse, setPulse] = useState(false);
  const completed = remaining <= 0;
  const doneCount = target - remaining;
  const progress = target > 0 ? Math.min(1, Math.max(0, doneCount / target)) : 1;

  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const handleTap = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (completed) return;
    setPulse(true);
    setTimeout(() => setPulse(false), 220);

    if (remaining === 1) {
      soundEngine.playCounterComplete();
    } else {
      soundEngine.playCounterTap();
    }
    onDecrement(id, target);
  };

  const handleReset = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    soundEngine.playCounterTap();
    onReset(id, target);
  };

  return (
    <div
      className={`tap-counter-wrap ${completed ? 'is-completed' : ''} ${pulse ? 'is-pulsing' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        id={`counter-btn-${id}`}
        className="tap-counter-main"
        onClick={handleTap}
        disabled={completed}
        aria-label={`${label} — المتبقي ${remaining}`}
      >
        <span className="tap-counter-ring-box" aria-hidden="true">
          <svg className="tap-counter-svg" viewBox="0 0 42 42">
            <circle className="ring-track" cx="21" cy="21" r={radius} />
            <circle
              className="ring-fill"
              cx="21"
              cy="21"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="tap-counter-num">
            {completed ? <Check size={16} strokeWidth={3} /> : toArabicDigits(remaining)}
          </span>
        </span>

        <span className="tap-counter-info">
          <span className="tap-counter-title">{label}</span>
          <span className="tap-counter-sub">
            {completed ? (
              <span className="done-badge-inline">
                <Sparkles size={12} /> تَمَّ بِحَمْدِ اللَّهِ ({formatRepetitionLabel(target, unit)})
              </span>
            ) : (
              <>
                اضغط بعد كل قراءة • المتبقي{' '}
                <strong>{formatRepetitionLabel(remaining, unit)}</strong> من {toArabicDigits(target)}
              </>
            )}
          </span>
        </span>
      </button>

      {doneCount > 0 && (
        <button
          type="button"
          id={`counter-reset-${id}`}
          className="tap-counter-reset"
          onClick={handleReset}
          title="إعادة العداد من البداية"
          aria-label="إعادة العداد"
        >
          <RotateCcw size={14} />
        </button>
      )}
    </div>
  );
};
