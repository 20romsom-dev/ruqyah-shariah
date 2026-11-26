import React, { useEffect, useRef, useState } from 'react';

interface PreloadSplashProps {
  soundEnabled: boolean;
  onComplete: () => void;
}

const SPARKLES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.08);
  const dist = 115 + (i % 4) * 52;
  const tx = Math.cos(angle) * dist;
  const ty = Math.sin(angle) * dist;
  const size = 5 + (i % 4) * 3;
  const delay = (i % 5) * 25;
  return { id: i, tx, ty, size, delay };
});

/**
 * 6-second Cold-Launch Intro:
 * - 0.0s -> 4.0s: Calm Islamic geometric/crescent/mushaf visual + original instrumental MP3 (`/audio/intro_islamic_ambient.mp3`, NO spoken Bismillah or voiceover).
 * - 4.0s -> 6.0s: Footer phrase «تمت البرمجة بواسطة أكيو ديزاين» animates smoothly from the footer to the center of the screen with a dedicated golden gleam sweep + signature chime (`/audio/accu_badge_chime.mp3`).
 * - Honors sound mute (`soundEnabled`) and `prefers-reduced-motion`.
 */
export const PreloadSplash: React.FC<PreloadSplashProps> = ({ soundEnabled, onComplete }) => {
  const [phase, setPhase] = useState<'islamic_intro' | 'mushaf_glow' | 'accu_spotlight'>('islamic_intro');
  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const badgeAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientStartedRef = useRef(false);
  const badgePlayedRef = useRef(false);
  const startMsRef = useRef<number>(0);

  const tryPlayAmbient = () => {
    if (!soundEnabled || ambientStartedRef.current) return;
    if (phase === 'accu_spotlight') return;
    if (!ambientAudioRef.current) {
      const a = new Audio('/audio/intro_islamic_ambient.mp3');
      a.volume = 0.85;
      ambientAudioRef.current = a;
    }
    const elapsedSec = Math.max(0, (performance.now() - startMsRef.current) / 1000);
    if (elapsedSec < 3.7) {
      try {
        ambientAudioRef.current.currentTime = elapsedSec;
      } catch {
        // ignore
      }
      ambientAudioRef.current
        .play()
        .then(() => {
          ambientStartedRef.current = true;
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    startMsRef.current = performance.now();
    tryPlayAmbient();

    const unlock = () => tryPlayAmbient();
    window.addEventListener('pointerdown', unlock, { once: true });

    const tMushaf = window.setTimeout(() => {
      setPhase('mushaf_glow');
    }, 1800);

    // At exactly 4.0s (4000ms): transition to ACCU DESIGN center badge + gleam + distinct sound effect
    const tAccu = window.setTimeout(() => {
      setPhase('accu_spotlight');
      if (ambientAudioRef.current) {
        ambientAudioRef.current.pause();
      }
      if (soundEnabled && !badgePlayedRef.current) {
        badgePlayedRef.current = true;
        const b = new Audio('/audio/accu_badge_chime.mp3');
        b.volume = 0.9;
        badgeAudioRef.current = b;
        b.play().catch(() => {});
      }
    }, 4000);

    // At exactly 6.0s (6000ms): open Home Dashboard immediately
    const tDone = window.setTimeout(() => {
      onComplete();
    }, 6000);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.clearTimeout(tMushaf);
      window.clearTimeout(tAccu);
      window.clearTimeout(tDone);
      ambientAudioRef.current?.pause();
      badgeAudioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onComplete, soundEnabled]);

  const stageClass =
    phase === 'islamic_intro'
      ? 'stage-crescent'
      : phase === 'mushaf_glow'
      ? 'stage-mushaf'
      : 'stage-accu-center';

  return (
    <div
      className={`sanctuary-preload-overlay ${stageClass} ${reducedMotion ? 'is-reduced-motion' : ''}`}
      onPointerDown={tryPlayAmbient}
      dir="rtl"
      data-preload-phase={phase}
      aria-label="شاشة المقدمة والترحيب"
    >
      <div className="preload-ambient-halo" />

      {/* 0s–4s Serene Islamic Visual Core */}
      <div className={`preload-center-core ${phase === 'accu_spotlight' ? 'is-faded-for-badge' : ''}`}>
        <div className="preload-morph-emblem">
          <span className="emblem-octagram oct-a" />
          <span className="emblem-octagram oct-b" />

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

          {!reducedMotion && (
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
            </div>
          )}
        </div>

        <div className="preload-typography">
          <span className="preload-ornament-kicker">۞ الرُّقْيَةُ الشَّرْعِيَّةُ وَالمَوَاقِيتُ ۞</span>
          <h1 className="preload-app-title">الشِّفَاءُ وَالحِصْنُ المَنِيعُ</h1>
          <p className="preload-app-subtitle">
            مَوْسُوعَةُ الرُّقْيَةِ الشَّرْعِيَّةِ وَالقُرْآنِ الكَرِيمِ وَمَوَاقِيتِ الصَّلَاةِ
          </p>
          <p className="preload-author-credit">
            تَمَّ الإِعْدَادُ بِوَاسِطَةِ : البَاحِثَةِ / حَنَان زَعْتَر
          </p>
        </div>
      </div>

      {/* Footer phrase at 0s–4s that rises smoothly to screen center at 4s–6s with ACCU DESIGN gleam */}
      <div
        id="preload-accu-badge"
        className={`preload-accu-badge-mover ${phase === 'accu_spotlight' ? 'is-centered-gleam' : 'is-docked-footer'}`}
      >
        <div className="accu-badge-pill">
          <span className="accu-badge-gleam-sweep" aria-hidden="true" />
          <span className="accu-badge-en-mark">ACCU DESIGN</span>
          <span className="accu-badge-ar-text">تَمَّتِ البَرْمَجَةُ بِوَاسِطَةِ أَكْيُو دِيزَايْن</span>
        </div>
      </div>
    </div>
  );
};
