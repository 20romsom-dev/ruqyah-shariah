import React, { useState, useEffect } from 'react';
import { Home, RotateCcw, Volume2, VolumeX, Sparkles, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { toArabicDigits } from '../utils/arabicNumerals';

interface TasbihPreset {
  id: string;
  text: string;
  virtue: string;
  defaultTarget: number;
}

const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'subhanallah',
    text: 'سُبْحَانَ اللَّهِ',
    virtue: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    text: 'الحَمْدُ لِلَّهِ',
    virtue: 'الحمد لله تملأ الميزان',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    text: 'اللَّهُ أَكْبَرُ',
    virtue: 'أحب الكلام إلى الله تعالى',
    defaultTarget: 33,
  },
  {
    id: 'tahlil',
    text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    virtue: 'عدل عشر رقاب وحرز من الشيطان',
    defaultTarget: 100,
  },
  {
    id: 'istighfar',
    text: 'أَسْتَغْفِرُ اللَّهَ العَظِيمَ وَأَتُوبُ إِلَيْهِ',
    virtue: 'مفتاح الفرج والرزق ومحو الخطايا',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ ﷺ',
    virtue: 'من صلى عليَّ واحدة صلى الله عليه بها عشراً',
    defaultTarget: 100,
  },
  {
    id: 'hawqala',
    text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    virtue: 'كنزٌ من كنوز الجنة',
    defaultTarget: 100,
  },
];

const TASBIH_STORAGE_KEY = 'ruqyah_tasbih_state_v1';

interface TasbihViewProps {
  onBackHome: () => void;
}

export const TasbihView: React.FC<TasbihViewProps> = ({ onBackHome }) => {
  const [presetId, setPresetId] = useState<string>('subhanallah');
  const [count, setCount] = useState<number>(0);
  const [target, setTarget] = useState<number>(33);
  const [totalAllTime, setTotalAllTime] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TASBIH_STORAGE_KEY) || '{}');
      return Number(saved.totalAllTime) || 0;
    } catch {
      return 0;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const activePreset = TASBIH_PRESETS.find((p) => p.id === presetId) || TASBIH_PRESETS[0];

  useEffect(() => {
    try {
      localStorage.setItem(
        TASBIH_STORAGE_KEY,
        JSON.stringify({ totalAllTime, presetId, count, target })
      );
    } catch {
      // ignore
    }
  }, [totalAllTime, presetId, count, target]);

  const handleSelectPreset = (p: TasbihPreset) => {
    setPresetId(p.id);
    setCount(0);
    setTarget(p.defaultTarget);
    if (soundEnabled) soundEngine.playCounterTap();
  };

  const handleIncrement = () => {
    const next = count + 1;
    setCount(next);
    setTotalAllTime((t) => t + 1);
    setPulseKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(target > 0 && next === target ? [25, 40, 25] : 14);
      } catch {
        // ignore
      }
    }
    if (soundEnabled) {
      if (target > 0 && next === target) {
        soundEngine.playCounterComplete();
      } else {
        soundEngine.playCounterTap();
      }
    }
  };

  const handleReset = () => {
    setCount(0);
    if (soundEnabled) soundEngine.playCounterTap();
  };

  // Render 33 glowing beads around the SVG ring
  const beadCount = 33;
  const activeBeads = target > 0 ? Math.min(beadCount, Math.round((count / target) * beadCount)) : count % beadCount;
  const isGoalReached = target > 0 && count >= target;

  return (
    <div className="worship-subpage-shell tasbih-page-shell" dir="rtl">
      <header className="home-menu-topbar">
        <button type="button" className="topbar-btn library-home-btn" onClick={onBackHome}>
          <Home size={15} />
          <span>الرَّئِيسِيَّة</span>
        </button>

        <div className="home-brand-pill">
          <Sparkles size={14} className="gold-icon" />
          <span>السُّبْحَةُ الإِلِكْتُرُونِيَّةُ</span>
        </div>

        <button
          type="button"
          className="topbar-btn"
          onClick={() => setSoundEnabled((s) => !s)}
          title="تفعيل أو كتم صوت التسبيح"
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{soundEnabled ? 'صَوْت' : 'صَامِت'}</span>
        </button>
      </header>

      <div className="tasbih-scroll-stage">
        {/* Dhikr Presets Horizontal Pills */}
        <div className="tasbih-presets-strip">
          {TASBIH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`tasbih-preset-chip ${presetId === p.id ? 'is-active' : ''}`}
              onClick={() => handleSelectPreset(p)}
            >
              {p.text}
            </button>
          ))}
        </div>

        {/* Active Dhikr Banner */}
        <div className="tasbih-dhikr-card">
          <h1 className="tasbih-dhikr-title">{activePreset.text}</h1>
          <p className="tasbih-dhikr-virtue">{activePreset.virtue}</p>
        </div>

        {/* Interactive Illuminated Pearl Bead Ring Button */}
        <div className="tasbih-ring-stage">
          <button
            type="button"
            id="btn-tasbih-tap-orb"
            className={`tasbih-orb-btn ${isGoalReached ? 'is-complete' : ''}`}
            onClick={handleIncrement}
            aria-label="اضغط للتسبيح"
          >
            <svg viewBox="0 0 260 260" className="tasbih-beads-svg" aria-hidden="true">
              <circle
                cx="130"
                cy="130"
                r="108"
                fill="none"
                stroke="rgba(218, 175, 78, 0.22)"
                strokeWidth="2"
              />
              {Array.from({ length: beadCount }).map((_, idx) => {
                const angle = (idx / beadCount) * Math.PI * 2 - Math.PI / 2;
                const cx = 130 + Math.cos(angle) * 108;
                const cy = 130 + Math.sin(angle) * 108;
                const lit = idx < activeBeads;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={lit ? 5.6 : 4.2}
                    fill={lit ? '#f6d365' : 'rgba(255,255,255,0.22)'}
                    stroke={lit ? '#fff7d6' : 'rgba(218,175,78,0.35)'}
                    strokeWidth={lit ? 1.4 : 0.8}
                  />
                );
              })}
            </svg>

            <div key={pulseKey} className="tasbih-orb-core">
              {isGoalReached && (
                <span className="tasbih-complete-pill">
                  <CheckCircle2 size={14} /> تَمَّ الوِرْدُ بفضل الله
                </span>
              )}
              <strong className="tasbih-count-big" id="tasbih-current-count">
                {toArabicDigits(count)}
              </strong>
              <span className="tasbih-target-caption">
                {target > 0 ? `من ${toArabicDigits(target)}` : 'تسبيح مفتوح ∞'}
              </span>
              <span className="tasbih-tap-hint">اضْغَطْ لِلتَّسْبِيحِ</span>
            </div>
          </button>
        </div>

        {/* Target Selector & Stats Row */}
        <div className="tasbih-controls-card">
          <div className="tasbih-target-row">
            <span>الهَدَف:</span>
            {[33, 99, 100, 0].map((t) => (
              <button
                key={t}
                type="button"
                className={`tasbih-mini-pill ${target === t ? 'is-active' : ''}`}
                onClick={() => setTarget(t)}
              >
                {t === 0 ? 'مفتوح ∞' : toArabicDigits(t)}
              </button>
            ))}
          </div>

          <div className="tasbih-footer-stats">
            <div className="tasbih-total-badge">
              <span>إِجْمَالِيُّ التَّسْبِيحَاتِ المَحْفُوظَةِ:</span>
              <strong>{toArabicDigits(totalAllTime)}</strong>
            </div>

            <button
              type="button"
              id="btn-tasbih-reset"
              className="tasbih-reset-btn"
              onClick={handleReset}
            >
              <RotateCcw size={14} />
              <span>تَصْفِير العَدَّاد</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
