import React, { useEffect, useRef, useState } from 'react';

interface PreloadSplashProps {
  soundEnabled: boolean;
  onComplete: () => void;
}

const SPARKLES = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * Math.PI * 2 + (i % 2 === 0 ? 0.09 : -0.09);
  const dist = 110 + (i % 5) * 46;
  const tx = Math.cos(angle) * dist;
  const ty = Math.sin(angle) * dist;
  const size = 4 + (i % 4) * 2.8;
  const delay = (i % 6) * 35;
  return { id: i, tx, ty, size, delay };
});

const FLOATING_STARS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 19) % 84)}%`,
  top: `${10 + ((i * 23) % 76)}%`,
  size: 2 + (i % 3) * 1.5,
  delay: `${(i * 0.22).toFixed(2)}s`,
  duration: `${2.2 + (i % 4) * 0.65}s`,
}));

/**
 * 6-second Cold-Launch Intro for «إسلام ناو | Islam Now»:
 * - 0.0s -> 4.0s: Multi-layer animated Islam Now emblem (orbiting golden rings, pulsing light waves,
 *   rotating Islamic octagram, floating stars, and AI-crafted Islam Now crest) + ambient intro audio.
 * - 4.0s -> 6.0s: Footer phrase «تمت البرمجة بواسطة أكيو ديزاين» animates smoothly from the footer
 *   to the center of the screen with a golden gleam sweep + signature chime.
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
    }, 1700);

    // At 4.0s: transition to ACCU DESIGN center badge + gleam + distinct sound effect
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

    // At 6.0s: open Home Dashboard immediately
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
      aria-label="شاشة المقدمة والترحيب — إسلام ناو Islam Now"
    >
      <div className="preload-ambient-halo" />
      {!reducedMotion && (
        <div className="preload-ambient-stars" aria-hidden="true">
          {FLOATING_STARS.map((st) => (
            <span
              key={st.id}
              className="preload-star-dot"
              style={{
                left: st.left,
                top: st.top,
                width: `${st.size}px`,
                height: `${st.size}px`,
                animationDelay: st.delay,
                animationDuration: st.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* 0s–4s Serene Multi-Layer Animated Islam Now Core */}
      <div className={`preload-center-core ${phase === 'accu_spotlight' ? 'is-faded-for-badge' : ''}`}>
        <div className="preload-morph-emblem islam-now-emblem">
          <span className="emblem-pulse-wave wave-1" aria-hidden="true" />
          <span className="emblem-pulse-wave wave-2" aria-hidden="true" />
          <span className="emblem-orbit-ring ring-outer" aria-hidden="true" />
          <span className="emblem-orbit-ring ring-inner" aria-hidden="true" />
          <span className="emblem-octagram oct-a" aria-hidden="true" />
          <span className="emblem-octagram oct-b" aria-hidden="true" />

          <div className="islam-now-logo-medallion">
            <img
              src="/art/islam-now-logo.webp"
              alt="شعار إسلام ناو Islam Now"
              className="islam-now-logo-img"
            />
            <span className="islam-now-logo-sheen" aria-hidden="true" />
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
          <span className="preload-ornament-kicker">۞ ISLAM NOW • بِسْمِ اللَّهِ نَبْدَأُ ۞</span>
          <h1 className="preload-app-title preload-shimmer-title">إِسْلَامُ نَاو</h1>
          <div className="preload-en-brand-pill">ISLAM NOW</div>
          <p className="preload-app-subtitle">
            المَوْسُوعَةُ الإِسْلَامِيَّةُ الشَّامِلَةُ • المُصْحَفُ وَالرُّقْيَةُ وَالإِذَاعَةُ وَتَفْسِيرُ الأَطْفَالِ
          </p>
          <p className="preload-author-credit">
            تَمَّ الإِعْدَادُ بِوَاسِطَةِ : البَاحِثَةِ / حَنِين السَّيِّد
          </p>
        </div>

        {/* Animated progress ribbon */}
        <div className="preload-progress-track" aria-hidden="true">
          <span className="preload-progress-fill" />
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
