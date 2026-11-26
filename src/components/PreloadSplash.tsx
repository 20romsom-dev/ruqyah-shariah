import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/soundEngine';

interface PreloadSplashProps {
  onComplete: () => void;
}

const SPARKLES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.08);
  const dist = 120 + (i % 4) * 58;
  const tx = Math.cos(angle) * dist;
  const ty = Math.sin(angle) * dist;
  const size = 5 + (i % 4) * 3;
  const delay = (i % 5) * 22;
  return { id: i, tx, ty, size, delay };
});

export const PreloadSplash: React.FC<PreloadSplashProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<'crescent' | 'mushaf' | 'burst'>('crescent');
  const audioPlayedRef = useRef(false);
  const bismillahAudioRef = useRef<HTMLAudioElement | null>(null);

  const triggerIntroSound = () => {
    if (audioPlayedRef.current) return;
    const ok = soundEngine.playIslamicPreloadIntro();
    if (!bismillahAudioRef.current) {
      const a = new Audio('/audio/intro_bismillah.mp3');
      a.volume = 0.92;
      bismillahAudioRef.current = a;
    }
    bismillahAudioRef.current
      .play()
      .then(() => {
        audioPlayedRef.current = true;
      })
      .catch(() => {
        if (ok) audioPlayedRef.current = true;
      });
  };

  useEffect(() => {
    // Attempt immediate autoplay (works seamlessly in Android Capacitor APK WebView!)
    triggerIntroSound();

    // Also attach 1-time pointer/touch unlock for mobile browsers that defer audio until touch
    const unlock = () => triggerIntroSound();
    window.addEventListener('pointerdown', unlock, { once: true });

    const tMorph = window.setTimeout(() => {
      setStage('mushaf');
    }, 950);

    const tBurst = window.setTimeout(() => {
      setStage('burst');
      soundEngine.playSparkleBurst();
    }, 2000);

    const tDone = window.setTimeout(() => {
      onComplete();
    }, 2680);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.clearTimeout(tMorph);
      window.clearTimeout(tBurst);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  return (
    <div
      className={`sanctuary-preload-overlay stage-${stage}`}
      onPointerDown={triggerIntroSound}
      dir="rtl"
      aria-label="شاشة الترحيب والدخول"
    >
      <div className="preload-ambient-halo" />

      <div className="preload-center-core">
        {/* Rotating Islamic Rub el Hizb 8-pointed star frame */}
        <div className="preload-morph-emblem">
          <span className="emblem-octagram oct-a" />
          <span className="emblem-octagram oct-b" />

          {/* Stage 1 Icon: Luminous Crescent & Star -> Morphs at 0.95s into Stage 2: Radiant Open Book & Shield */}
          <div className="emblem-icon-layer icon-crescent">
            <svg viewBox="0 0 80 80" width="66" height="66" aria-hidden="true">
              <defs>
                <linearGradient id="goldGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c4" />
                  <stop offset="50%" stopColor="#e5b84b" />
                  <stop offset="100%" stopColor="#b57e1d" />
                </linearGradient>
              </defs>
              <path
                d="M49 16c-13.8 0-25 11.2-25 25s11.2 25 25 25c5.8 0 11.1-2 15.3-5.3-3.1 1.1-6.4 1.7-9.9 1.7-15.2 0-27.5-12.3-27.5-27.5 0-8.1 3.5-15.4 9.1-20.4C40 15.4 44.4 16 49 16z"
                fill="url(#goldGrad1)"
              />
              <polygon
                points="54,23 56.4,28.2 62,28.8 57.8,32.6 59,38.1 54,35.3 49,38.1 50.2,32.6 46,28.8 51.6,28.2"
                fill="#fff5cf"
              />
            </svg>
          </div>

          <div className="emblem-icon-layer icon-mushaf">
            <svg viewBox="0 0 80 80" width="68" height="68" aria-hidden="true">
              <defs>
                <linearGradient id="goldGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff7d6" />
                  <stop offset="55%" stopColor="#e8bc52" />
                  <stop offset="100%" stopColor="#b37b18" />
                </linearGradient>
              </defs>
              {/* Shield + Open Illuminated Book + Rays */}
              <path
                d="M40 12 L62 21 V39 C62 53.5 52.5 64 40 69 C27.5 64 18 53.5 18 39 V21 Z"
                fill="rgba(8,42,31,0.85)"
                stroke="url(#goldGrad2)"
                strokeWidth="2.6"
              />
              <path
                d="M25 32 C31 30 36 31 40 34 C44 31 49 30 55 32 V50 C49 48 44 49 40 52 C36 49 31 48 25 50 Z"
                fill="url(#goldGrad2)"
              />
              <line x1="40" y1="34" x2="40" y2="52" stroke="#082a1f" strokeWidth="1.8" />
              <circle cx="40" cy="23" r="2.8" fill="#fff6d1" />
            </svg>
          </div>

          {/* Luminous Sparkling Explosion Particles */}
          <div className="sparkle-burst-field" aria-hidden="true">
            {SPARKLES.map((sp) => (
              <span
                key={sp.id}
                className="sparkle-particle"
                style={
                  {
                    '--tx': `${sp.tx.toFixed(1)}px`,
                    '--ty': `${sp.ty.toFixed(1)}px`,
                    '--sp-size': `${sp.size}px`,
                    '--sp-delay': `${sp.delay}ms`,
                  } as React.CSSProperties
                }
              />
            ))}
            <span className="sparkle-shockwave-ring" />
          </div>
        </div>

        {/* Animated App Name & Bismillah + Researcher Credit under Sparkling Icon */}
        <div className="preload-typography">
          <span className="preload-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
          <h1 className="preload-app-title">الشِّفَاءُ وَالحِصْنُ المَنِيعُ</h1>
          <p className="preload-app-subtitle">مَوْسُوعَةُ الرُّقْيَةِ الشَّرْعِيَّةِ وَالأَذْكَارِ التَّفَاعُلِيَّةِ</p>
          <p className="preload-author-credit">
            تَمَّ الإِعْدَادُ بِوَاسِطَةِ : البَاحِثَةِ / حَنَان زَعْتَر
          </p>
        </div>
      </div>

      {/* Footer Credit during the 2-second Preload */}
      <footer className="preload-footer-credit">
        <span>بَرْمَجَةٌ بِوَاسِطَةِ / أَكْيُودِيزَايْن</span>
      </footer>
    </div>
  );
};
