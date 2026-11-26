import React, { useEffect, useRef, useState } from 'react';
import { VolumeX, MapPin, Clock, Sparkles } from 'lucide-react';
import {
  getAdhanVoiceById,
  resolvePlayableAdhanUrl,
  findActiveAdhanPhrase,
  type AdhanVoiceDefinition,
} from '../data/adhanVoices';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';
import { toArabicDigits } from '../utils/arabicNumerals';

export interface ActiveAdhanSession {
  prayerId: string;
  prayerNameAr: string;
  cityNameAr: string;
  timeFormatted: string;
  voiceId: string;
  /** True when native Android ForegroundService is already playing the audio */
  nativeAudioAlreadyPlaying?: boolean;
  startedAtMs?: number;
}

interface AdhanFullScreenOverlayProps {
  session: ActiveAdhanSession;
  onDismiss: () => void;
}

export const AdhanFullScreenOverlay: React.FC<AdhanFullScreenOverlayProps> = ({
  session,
  onDismiss,
}) => {
  const voice: AdhanVoiceDefinition = getAdhanVoiceById(session.voiceId);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const baseStartMs = session.startedAtMs || Date.now();

    // If native Android ForegroundService is already playing audio (from background/lockscreen notification),
    // track elapsed time against startedAtMs without double-playing a second WebView <audio>!
    if (session.nativeAudioAlreadyPlaying) {
      const tickNative = () => {
        if (cancelled) return;
        const sec = Math.max(0, (Date.now() - baseStartMs) / 1000);
        setElapsedSec(sec);
        if (sec > voice.durationSec + 2) {
          onDismiss();
          return;
        }
        rafId = requestAnimationFrame(tickNative);
      };
      rafId = requestAnimationFrame(tickNative);
      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
      };
    }

    // Foreground WebView / Preview playback
    const startWebAudio = async () => {
      const url = await resolvePlayableAdhanUrl(voice);
      if (cancelled) return;
      const a = new Audio(url);
      a.volume = 1.0;
      audioRef.current = a;

      const loop = () => {
        if (cancelled) return;
        if (audioRef.current) {
          setElapsedSec(audioRef.current.currentTime);
        }
        rafId = requestAnimationFrame(loop);
      };

      a.onplaying = () => {
        rafId = requestAnimationFrame(loop);
      };
      a.onended = () => {
        if (!cancelled) onDismiss();
      };
      a.play().catch(() => {
        // Fallback wall-clock timer if browser blocks autoplay
        const t0 = performance.now();
        const tick = () => {
          if (cancelled) return;
          const s = (performance.now() - t0) / 1000;
          setElapsedSec(s);
          if (s < voice.durationSec) rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      });
    };

    startWebAudio();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [session, voice, onDismiss]);

  const handleStopAdhan = async () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    await RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
    await RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
    onDismiss();
  };

  const activeCue = findActiveAdhanPhrase(voice, elapsedSec);

  return (
    <div
      className="adhan-fullscreen-overlay"
      id="adhan-fullscreen-screen"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`نداء صلاة ${session.prayerNameAr}`}
    >
      {/* Bundled Islamic Mihrab Background Artwork */}
      <div
        className="adhan-bg-artwork"
        style={{ backgroundImage: `url('/art/mihrab-dua.webp')` }}
        aria-hidden="true"
      />
      <div className="adhan-bg-scrim" aria-hidden="true" />

      <div className="adhan-overlay-content">
        <div className="adhan-top-badges">
          <span className="adhan-live-pill">
            <Sparkles size={13} /> حَانَ الآنَ مَوْعِدُ الأَذَانِ
          </span>
          <span className="adhan-muezzin-pill">{voice.muezzinAr}</span>
        </div>

        <h1 className="adhan-prayer-heading">صَلَاةُ {session.prayerNameAr}</h1>

        <div className="adhan-meta-pills">
          <span className="adhan-meta-chip">
            <MapPin size={14} /> {session.cityNameAr}
          </span>
          <span className="adhan-meta-chip">
            <Clock size={14} /> {session.timeFormatted}
          </span>
        </div>

        {/* Synchronized Live Adhan Phrase Stage */}
        <div className="adhan-live-phrase-card">
          <p className="adhan-active-phrase-text" id="adhan-live-phrase">
            {activeCue ? activeCue.phrase.text : 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ'}
          </p>

          <div className="adhan-phrases-dots" aria-hidden="true">
            {voice.phrases.map((_, idx) => (
              <span
                key={idx}
                className={`adhan-phrase-dot ${
                  activeCue && idx === activeCue.index
                    ? 'is-current'
                    : activeCue && idx < activeCue.index
                    ? 'is-done'
                    : ''
                }`}
              />
            ))}
          </div>

          <span className="adhan-elapsed-caption">
            {toArabicDigits(Math.floor(elapsedSec))} ث / {toArabicDigits(Math.round(voice.durationSec))} ث
          </span>
        </div>

        {/* Prominent Stop Adhan Button */}
        <button
          type="button"
          id="btn-stop-adhan-now"
          className="adhan-stop-prominent-btn"
          onClick={handleStopAdhan}
        >
          <VolumeX size={20} />
          <span>إِيقَافُ صَوْتِ الأَذَانِ وَالإِغْلَاق</span>
        </button>
      </div>
    </div>
  );
};
