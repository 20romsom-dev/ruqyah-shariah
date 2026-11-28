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
  mode?: 'adhan' | 'iqamah';
  prayerId: string;
  prayerNameAr: string;
  cityNameAr: string;
  timeFormatted: string;
  voiceId: string;
  /** True when native Android ForegroundService is already playing the audio */
  nativeAudioAlreadyPlaying?: boolean;
  startedAtMs?: number;
  /** Custom image & text used when mode === 'iqamah' */
  iqamahImageUrl?: string;
  iqamahCustomText?: string;
  iqamahCustomSubtitle?: string;
  isForcedOutsideTime?: boolean;
}

interface AdhanFullScreenOverlayProps {
  session: ActiveAdhanSession;
  onDismiss: () => void;
}

const ADHAN_BG_SLIDES = [
  '/art/mihrab-dua.webp',
  '/art/cinema-morning-mosque.webp',
  '/art/cinema-morning-colonnade.webp',
  '/art/rawdah-madinah.webp',
  '/art/cinema-evening-sanctuary.webp',
];

export const AdhanFullScreenOverlay: React.FC<AdhanFullScreenOverlayProps> = ({
  session,
  onDismiss,
}) => {
  const isIqamah = session.mode === 'iqamah';
  const voice: AdhanVoiceDefinition = getAdhanVoiceById(session.voiceId);
  const totalDurSec = isIqamah ? 9.3 : voice.durationSec;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  // Listen for hardware Volume Up / Volume Down global stop event
  useEffect(() => {
    const onStopAll = () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
      RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
      onDismiss();
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
  }, [onDismiss]);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const baseStartMs = session.startedAtMs || Date.now();

    if (session.nativeAudioAlreadyPlaying) {
      const tickNative = () => {
        if (cancelled) return;
        const sec = Math.max(0, (Date.now() - baseStartMs) / 1000);
        setElapsedSec(Math.min(sec, totalDurSec));
        if (sec < totalDurSec + 1) {
          rafId = requestAnimationFrame(tickNative);
        }
      };
      rafId = requestAnimationFrame(tickNative);
      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
      };
    }

    const startWebAudio = async () => {
      const url = isIqamah
        ? '/audio/iqamah_alafasy.mp3'
        : await resolvePlayableAdhanUrl(voice);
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
        if (!cancelled) {
          setElapsedSec(totalDurSec);
          cancelAnimationFrame(rafId);
        }
      };
      a.play().catch(() => {
        const t0 = performance.now();
        const tick = () => {
          if (cancelled) return;
          const s = (performance.now() - t0) / 1000;
          setElapsedSec(s);
          if (s < totalDurSec) rafId = requestAnimationFrame(tick);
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
  }, [session, voice, isIqamah, totalDurSec, onDismiss]);

  const handleStopAdhan = async () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    await RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
    await RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
    onDismiss();
  };

  const activeCue = !isIqamah ? findActiveAdhanPhrase(voice, elapsedSec) : null;
  const bgUrl = isIqamah
    ? session.iqamahImageUrl || '/art/cinema-iqamah-mihrab.webp'
    : ADHAN_BG_SLIDES[(activeCue ? Math.floor(activeCue.index / 2) : 0) % ADHAN_BG_SLIDES.length];

  return (
    <div
      className={`adhan-fullscreen-overlay ${isIqamah ? 'is-iqamah-mode' : ''}`}
      id="adhan-fullscreen-screen"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={isIqamah ? `إقامة صلاة ${session.prayerNameAr}` : `نداء صلاة ${session.prayerNameAr}`}
    >
      <div
        key={bgUrl}
        className="adhan-bg-artwork adhan-ken-burns"
        style={{ backgroundImage: `url('${bgUrl}')` }}
        aria-hidden="true"
      />
      <div className="adhan-bg-scrim" aria-hidden="true" />

      <div className="adhan-overlay-content">
        <div className="adhan-top-badges">
          <span className="adhan-live-pill">
            <Sparkles size={13} />{' '}
            {isIqamah
              ? 'إِقَامَةُ الصَّلَاةِ الآنَ'
              : session.isForcedOutsideTime
              ? 'تَشْغِيلُ الأَذَانِ المَرْئِيِّ الكَامِلِ'
              : 'حَانَ الآنَ مَوْعِدُ الأَذَانِ'}
          </span>
          <span className="adhan-muezzin-pill">
            {isIqamah ? 'فضيلة الشيخ مشاري راشد العفاسي (أوفلاين)' : voice.muezzinAr}
          </span>
        </div>

        <h1 className="adhan-prayer-heading">
          {isIqamah ? `إِقَامَةُ صَلَاةِ ${session.prayerNameAr}` : `صَلَاةُ ${session.prayerNameAr}`}
        </h1>

        <div className="adhan-meta-pills">
          <span className="adhan-meta-chip">
            <MapPin size={14} /> {session.cityNameAr}
          </span>
          {session.timeFormatted && (
            <span className="adhan-meta-chip">
              <Clock size={14} /> {session.timeFormatted}
            </span>
          )}
        </div>

        {/* Synchronized Live Phrase Stage */}
        <div className="adhan-live-phrase-card">
          <p className="adhan-active-phrase-text" id="adhan-live-phrase">
            {isIqamah
              ? session.iqamahCustomText || 'قَدْ قَامَتِ الصَّلَاةُ ۞ قَدْ قَامَتِ الصَّلَاةُ'
              : activeCue
              ? activeCue.phrase.text
              : 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ'}
          </p>

          {isIqamah && session.iqamahCustomSubtitle && (
            <p className="iqamah-custom-subtitle">{session.iqamahCustomSubtitle}</p>
          )}

          {!isIqamah && (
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
          )}

          <span className="adhan-elapsed-caption">
            {toArabicDigits(Math.floor(elapsedSec))} ث / {toArabicDigits(Math.round(totalDurSec))} ث
          </span>
        </div>

        <button
          type="button"
          id="btn-stop-adhan-now"
          className="adhan-stop-prominent-btn"
          onClick={handleStopAdhan}
        >
          <VolumeX size={20} />
          <span>{isIqamah ? 'إِيقَافُ صَوْتِ الإِقَامَةِ وَالإِغْلَاق' : 'إِيقَافُ صَوْتِ الأَذَانِ وَالإِغْلَاق'}</span>
        </button>
      </div>
    </div>
  );
};
