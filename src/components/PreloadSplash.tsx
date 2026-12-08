import React, { useEffect, useRef, useState } from 'react';

interface PreloadSplashProps {
  soundEnabled: boolean;
  onComplete: () => void;
}

/**
 * Calm, Minimal 5.4-second Cold-Launch Intro for «إسلام ناو — Islam Now»:
 * - 0.0s -> 3.3s: Serene glowing Islam Now icon + clean loading ribbon (no text clutter).
 * - 3.3s -> 5.4s: Fresh cinematic center reveal of «ACCU DESIGN — تمت البرمجة بواسطة أكيو ديزاين»
 *   with expanding golden ornament lines before entering the app.
 */
export const PreloadSplash: React.FC<PreloadSplashProps> = ({ soundEnabled, onComplete }) => {
  const [phase, setPhase] = useState<'brand_calm' | 'accu_curtain'>('brand_calm');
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
    if (phase === 'accu_curtain') return;
    if (!ambientAudioRef.current) {
      const a = new Audio('/audio/intro_islamic_ambient.mp3');
      a.volume = 0.72;
      ambientAudioRef.current = a;
    }
    const elapsedSec = Math.max(0, (performance.now() - startMsRef.current) / 1000);
    if (elapsedSec < 3.1) {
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

    const tAccu = window.setTimeout(() => {
      setPhase('accu_curtain');
      if (ambientAudioRef.current) {
        ambientAudioRef.current.pause();
      }
      if (soundEnabled && !badgePlayedRef.current) {
        badgePlayedRef.current = true;
        const b = new Audio('/audio/accu_badge_chime.mp3');
        b.volume = 0.85;
        badgeAudioRef.current = b;
        b.play().catch(() => {});
      }
    }, 3300);

    const tDone = window.setTimeout(() => {
      onComplete();
    }, 5400);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.clearTimeout(tAccu);
      window.clearTimeout(tDone);
      ambientAudioRef.current?.pause();
      badgeAudioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onComplete, soundEnabled]);

  return (
    <div
      className={`sanctuary-preload-overlay preload-calm-mode ${
        phase === 'accu_curtain' ? 'is-accu-curtain' : ''
      } ${reducedMotion ? 'is-reduced-motion' : ''}`}
      onPointerDown={tryPlayAmbient}
      dir="rtl"
      data-preload-phase={phase}
      aria-label="إسلام ناو"
    >
      <div className="preload-ambient-halo" />

      {/* Stage 1: Calm Icon + Minimal Loading Bar */}
      <div className={`preload-calm-brand ${phase === 'accu_curtain' ? 'is-hidden' : ''}`}>
        <div className="preload-calm-icon-wrap">
          <span className="preload-calm-ring" aria-hidden="true" />
          <div className="islam-now-logo-medallion preload-calm-medallion">
            <img
              src="/art/islam-now-logo.webp"
              alt="إسلام ناو"
              className="islam-now-logo-img"
            />
          </div>
        </div>

        <h1 className="preload-calm-title">إِسْلَامُ نَاو</h1>

        <div className="preload-progress-track preload-calm-track" aria-hidden="true">
          <span className="preload-progress-fill preload-calm-fill" />
        </div>
      </div>

      {/* Stage 2: Fresh Cinematic Center Reveal for ACCU DESIGN */}
      {phase === 'accu_curtain' && (
        <div className="accu-cinematic-center" id="preload-accu-badge">
          <span className="accu-cinematic-line top-line" aria-hidden="true" />
          <div className="accu-cinematic-en">ACCU DESIGN</div>
          <div className="accu-cinematic-ar">تَمَّتِ البَرْمَجَةُ بِوَاسِطَةِ أَكْيُو دِيزَايْن</div>
          <span className="accu-cinematic-line bottom-line" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
