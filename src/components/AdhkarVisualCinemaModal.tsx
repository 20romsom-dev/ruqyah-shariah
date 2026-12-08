import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Download,
  CheckCircle2,
  Trash2,
  Sun,
  Moon,
  Sparkles,
  List,
  Loader2,
  Volume2,
} from 'lucide-react';
import {
  ADHKAR_CINEMA_CUES,
  ADHKAR_RECITER_OPTIONS,
  findActiveAdhkarCue,
  isAdhkarOptionAvailableOffline,
  downloadAdhkarOptionForOffline,
  deleteDownloadedAdhkarOption,
  resolveAdhkarPlayableUrl,
  type AdhkarCinemaKind,
  type AdhkarReciterOption,
} from '../data/adhkarCinemaData';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';
import { toArabicDigits } from '../utils/arabicNumerals';

interface AdhkarVisualCinemaModalProps {
  isOpen: boolean;
  initialKind?: AdhkarCinemaKind;
  autoPlay?: boolean;
  nativeAudioAlreadyPlaying?: boolean;
  startedAtMs?: number;
  onClose: () => void;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${toArabicDigits(String(m).padStart(2, '0'))}:${toArabicDigits(String(r).padStart(2, '0'))}`;
}

export const AdhkarVisualCinemaModal: React.FC<AdhkarVisualCinemaModalProps> = ({
  isOpen,
  initialKind = 'morning',
  autoPlay = false,
  nativeAudioAlreadyPlaying = false,
  startedAtMs,
  onClose,
}) => {
  const [kind, setKind] = useState<AdhkarCinemaKind>(initialKind);
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() =>
    initialKind === 'morning' ? 'morning_alafasy_bundled' : 'evening_alafasy_bundled'
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(1254.9);
  const [offlineMap, setOfflineMap] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCueList, setShowCueList] = useState<boolean>(false);
  const [showVoicePicker, setShowVoicePicker] = useState<boolean>(false);
  const [usingNativeSync, setUsingNativeSync] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const options = ADHKAR_RECITER_OPTIONS[kind];
  const activeOption: AdhkarReciterOption = useMemo(
    () => options.find((o) => o.id === selectedReciterId) || options[0],
    [options, selectedReciterId]
  );
  const cues = ADHKAR_CINEMA_CUES[kind];

  const refreshOfflineStatus = async () => {
    const next: Record<string, boolean> = {};
    for (const k of ['morning', 'evening'] as AdhkarCinemaKind[]) {
      for (const opt of ADHKAR_RECITER_OPTIONS[k]) {
        next[opt.id] = await isAdhkarOptionAvailableOffline(opt);
      }
    }
    setOfflineMap(next);
  };

  useEffect(() => {
    if (isOpen) {
      setKind(initialKind);
      setSelectedReciterId(
        initialKind === 'morning' ? 'morning_alafasy_bundled' : 'evening_alafasy_bundled'
      );
      setDurationSec(initialKind === 'morning' ? 1254.9 : 1257.22);
      setErrorMsg(null);
      refreshOfflineStatus();

      if (nativeAudioAlreadyPlaying) {
        setUsingNativeSync(true);
        setIsPlaying(true);
        const baseMs = startedAtMs || Date.now();
        const maxDur = initialKind === 'morning' ? 1254.9 : 1257.22;
        const tickNative = () => {
          const sec = Math.max(0, (Date.now() - baseMs) / 1000);
          setCurrentSec(Math.min(sec, maxDur));
          if (sec < maxDur + 1) {
            rafRef.current = requestAnimationFrame(tickNative);
          } else {
            setIsPlaying(false);
            onClose();
            RuqyahWorshipBridge.releaseScreen(true).catch(() => {});
          }
        };
        rafRef.current = requestAnimationFrame(tickNative);
      } else {
        setUsingNativeSync(false);
        setCurrentSec(0);
        if (autoPlay) {
          window.setTimeout(() => {
            startPlaybackAt(0);
          }, 180);
        }
      }
    } else {
      stopAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialKind, autoPlay, nativeAudioAlreadyPlaying, startedAtMs]);

  // Listen to hardware Volume Up / Volume Down global stop signal & native completion
  useEffect(() => {
    const onStopAll = () => {
      stopAudio();
    };
    const onNativeDone = () => {
      if (isOpen && (usingNativeSync || nativeAudioAlreadyPlaying)) {
        stopAudio();
        onClose();
        RuqyahWorshipBridge.releaseScreen(true).catch(() => {});
      }
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    window.addEventListener('ruqyah-adhan-completed', onNativeDone);
    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
      window.removeEventListener('ruqyah-adhan-completed', onNativeDone);
    };
  }, [isOpen, usingNativeSync, nativeAudioAlreadyPlaying, onClose]);

  const stopAudio = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (usingNativeSync || nativeAudioAlreadyPlaying) {
      RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
      RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
      setUsingNativeSync(false);
    }
    setIsPlaying(false);
    setIsLoading(false);
  };

  const switchKind = (nextKind: AdhkarCinemaKind) => {
    stopAudio();
    setKind(nextKind);
    setSelectedReciterId(
      nextKind === 'morning' ? 'morning_alafasy_bundled' : 'evening_alafasy_bundled'
    );
    setCurrentSec(0);
    setErrorMsg(null);
  };

  const startPlaybackAt = async (startAtSec = currentSec) => {
    setErrorMsg(null);
    const isOfflineReady = activeOption.isBundled || offlineMap[activeOption.id];
    if (!isOfflineReady && typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMsg('هذا التسجيل غير مُحمّل بعد وأنت غير متصل بالإنترنت — اضغط «تحميل أوفلاين» عند توفر الاتصال.');
      return;
    }

    if (audioRef.current && !audioRef.current.ended) {
      audioRef.current.currentTime = startAtSec;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      return;
    }

    setIsLoading(true);
    const url = await resolveAdhkarPlayableUrl(activeOption);
    const a = new Audio(url);
    a.preload = 'auto';
    audioRef.current = a;

    const tick = () => {
      if (audioRef.current) {
        setCurrentSec(audioRef.current.currentTime);
        if (Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 10) {
          setDurationSec(audioRef.current.duration);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    a.onloadedmetadata = () => {
      if (Number.isFinite(a.duration) && a.duration > 10) {
        setDurationSec(a.duration);
      }
      if (startAtSec > 0.3) {
        a.currentTime = startAtSec;
      }
    };

    a.onplaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    a.onpause = () => {
      setIsPlaying(false);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    a.onended = () => {
      setIsPlaying(false);
      setCurrentSec(0);
      window.setTimeout(() => {
        onClose();
        RuqyahWorshipBridge.releaseScreen(true);
      }, 1500);
    };

    a.onerror = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMsg('تعذّر تشغيل الملف الصوتي — اضغط زر «تحميل أوفلاين» لحفظه داخل الجهاز.');
    };

    a.play().catch(() => {
      setIsLoading(false);
    });
  };

  const togglePlayPause = () => {
    if (usingNativeSync) {
      // Stop native foreground service cleanly — NEVER start a second WebView audio when pausing!
      stopAudio();
      return;
    }
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      startPlaybackAt(currentSec);
    }
  };

  const handleDownloadOption = async (opt: AdhkarReciterOption) => {
    setErrorMsg(null);
    setDownloadingId(opt.id);
    setDownloadPct(5);
    try {
      await downloadAdhkarOptionForOffline(opt, (pct) => setDownloadPct(pct));
      await refreshOfflineStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر التنزيل، حاول مجددًا.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteOption = async (opt: AdhkarReciterOption) => {
    if (selectedReciterId === opt.id) stopAudio();
    await deleteDownloadedAdhkarOption(opt);
    await refreshOfflineStatus();
  };

  if (!isOpen) return null;

  const baseDuration = kind === 'morning' ? 1254.9 : 1257.18;
  const durationScale = activeOption.hasExactWordSync ? 1 : (durationSec || activeOption.durationSec) / baseDuration;
  const { index: activeCueIdx, cue: activeCue } = findActiveAdhkarCue(kind, currentSec, durationScale);
  const effectiveTotal = durationSec > 10 ? durationSec : activeOption.durationSec;
  const progressPct = Math.min(100, Math.max(0, (currentSec / Math.max(1, effectiveTotal)) * 100));
  const isCurrentOffline = activeOption.isBundled || Boolean(offlineMap[activeOption.id]);

  const jumpToCue = (cueIdx: number) => {
    const target = cues[Math.max(0, Math.min(cues.length - 1, cueIdx))];
    if (!target) return;
    if (usingNativeSync) {
      stopAudio();
    }
    const sec = target.startSec * durationScale + 0.08;
    setCurrentSec(sec);
    if (audioRef.current) {
      audioRef.current.currentTime = sec;
      if (!isPlaying) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    } else {
      startPlaybackAt(sec);
    }
    setShowCueList(false);
  };

  return (
    <div
      className="adhkar-cinema-fullscreen"
      id="adhkar-visual-cinema-modal"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={kind === 'morning' ? 'فيديو أذكار الصباح المتزامن' : 'فيديو أذكار المساء المتزامن'}
    >
      {/* Animated Ken-Burns Generated Artwork Scene */}
      <div
        key={activeCue.image}
        className={`adhkar-cinema-bg-scene ${isPlaying ? 'is-animating' : ''}`}
        style={{ backgroundImage: `url('${activeCue.image}')` }}
        aria-hidden="true"
      />
      <div className={`adhkar-cinema-scrim is-${kind}`} aria-hidden="true" />

      {/* Top Cinema Header */}
      <header className="adhkar-cinema-topbar">
        <div className="adhkar-cinema-mode-tabs">
          <button
            type="button"
            id="btn-cinema-tab-morning"
            className={`cinema-mode-pill ${kind === 'morning' ? 'is-active' : ''}`}
            onClick={() => switchKind('morning')}
          >
            <Sun size={14} />
            <span>أَذْكَارُ الصَّبَاحِ (أُوفْلَايْن)</span>
          </button>
          <button
            type="button"
            id="btn-cinema-tab-evening"
            className={`cinema-mode-pill ${kind === 'evening' ? 'is-active' : ''}`}
            onClick={() => switchKind('evening')}
          >
            <Moon size={14} />
            <span>أَذْكَارُ المَسَاءِ</span>
          </button>
        </div>

        <div className="adhkar-cinema-top-actions">
          <button
            type="button"
            id="btn-cinema-voices"
            className="cinema-icon-pill"
            onClick={() => {
              setShowVoicePicker((v) => !v);
              setShowCueList(false);
            }}
            title="اختيار الشيخ وتنزيل الصوت للعمل أوفلاين"
          >
            <Volume2 size={14} />
            <span>{activeOption.sheikhAr.replace('فضيلة الشيخ ', '')}</span>
          </button>

          <button
            type="button"
            id="btn-cinema-cuelist"
            className="cinema-icon-pill"
            onClick={() => {
              setShowCueList((v) => !v);
              setShowVoicePicker(false);
            }}
            title="قائمة فقرات الذكر والتوقيتات"
          >
            <List size={15} />
            <span>
              {toArabicDigits(activeCueIdx + 1)}/{toArabicDigits(cues.length)}
            </span>
          </button>

          <button
            type="button"
            id="btn-close-adhkar-cinema"
            className="cinema-close-btn"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            aria-label="إغلاق العرض المرئي"
          >
            <X size={18} />
          </button>
        </div>
      </header>

      {/* Main Synchronized Video-Style Subtitle Stage */}
      <main className="adhkar-cinema-stage">
        <div className="cinema-status-badges-row">
          <span className="cinema-sheikh-badge">
            <Sparkles size={12} /> {activeOption.sheikhAr}
          </span>
          {isCurrentOffline ? (
            <span className="cinema-offline-ready-badge">
              <CheckCircle2 size={12} /> مَحْفُوظٌ أُوفْلَايْن بِالجِهَازِ
            </span>
          ) : (
            <button
              type="button"
              id="btn-download-evening-adhkar-now"
              className="cinema-download-cta-badge"
              disabled={downloadingId === activeOption.id}
              onClick={() => handleDownloadOption(activeOption)}
            >
              {downloadingId === activeOption.id ? (
                <>
                  <Loader2 size={12} className="spin-icon" /> جَارِي التَّحْمِيلُ ({toArabicDigits(downloadPct)}٪)
                </>
              ) : (
                <>
                  <Download size={12} /> تَحْمِيلُ أَذْكَارِ المَسَاءِ أُوفْلَايْن ({activeOption.fileSizeLabel.split(' ')[0]} م.ب)
                </>
              )}
            </button>
          )}
        </div>

        <div className="adhkar-cinema-caption-card" key={`${kind}_${activeCueIdx}`}>
          <div className="cinema-caption-head">
            <span className="cinema-cue-title">{activeCue.title}</span>
            {activeCue.repBadge && <span className="cinema-rep-pill">{activeCue.repBadge}</span>}
          </div>

          <p className="cinema-verbatim-arabic-text" id="cinema-live-dhikr-text">
            {activeCue.text}
          </p>
        </div>

        {errorMsg && <div className="cinema-error-banner">{errorMsg}</div>}
      </main>

      {/* Voice & Offline Download Drawer */}
      {showVoicePicker && (
        <div className="cinema-drawer-panel" dir="rtl">
          <div className="cinema-drawer-head">
            <h4>أَصْوَاتُ الشُّيُوخِ وَالتَّحْمِيلُ لِلْعَمَلِ بِدُونِ إِنْتَرْنِت</h4>
            <button type="button" onClick={() => setShowVoicePicker(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="cinema-drawer-list">
            {options.map((opt) => {
              const ready = opt.isBundled || Boolean(offlineMap[opt.id]);
              const isSel = selectedReciterId === opt.id;
              const isDl = downloadingId === opt.id;
              return (
                <div key={opt.id} className={`cinema-voice-row ${isSel ? 'is-selected' : ''}`}>
                  <div
                    className="cinema-voice-info"
                    onClick={() => {
                      stopAudio();
                      setSelectedReciterId(opt.id);
                      setCurrentSec(0);
                      setShowVoicePicker(false);
                    }}
                  >
                    <strong>{opt.nameAr}</strong>
                    <small>
                      {opt.fileSizeLabel} • {ready ? 'جاهز أوفلاين ✓' : 'يحتاج تحميلاً لمرة واحدة'}
                    </small>
                  </div>
                  <div className="cinema-voice-btns">
                    {!opt.isBundled && !ready && (
                      <button
                        type="button"
                        className="cinema-mini-dl-btn"
                        disabled={isDl}
                        onClick={() => handleDownloadOption(opt)}
                      >
                        {isDl ? `${toArabicDigits(downloadPct)}٪` : 'تحميل'}
                      </button>
                    )}
                    {!opt.isBundled && ready && (
                      <button
                        type="button"
                        className="cinema-mini-del-btn"
                        onClick={() => handleDeleteOption(opt)}
                        title="حذف الملف المحمّل"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Timestamped Verbatim Cues Drawer */}
      {showCueList && (
        <div className="cinema-drawer-panel" dir="rtl">
          <div className="cinema-drawer-head">
            <h4>فِهْرِسُ التَّفْرِيغِ الحَرْفِيِّ المُتَزَامِنِ مَعَ العَفَاسِي ({toArabicDigits(cues.length)} مَقْطَعًا)</h4>
            <button type="button" onClick={() => setShowCueList(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="cinema-drawer-list">
            {cues.map((c, idx) => (
              <button
                key={idx}
                type="button"
                className={`cinema-cue-jump-row ${idx === activeCueIdx ? 'is-active' : ''}`}
                onClick={() => jumpToCue(idx)}
              >
                <span className="cue-jump-time">{formatMMSS(c.startSec)}</span>
                <span className="cue-jump-title">{c.title}</span>
                {c.repBadge && <span className="cue-jump-rep">{c.repBadge}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Video Timeline & Transport Controls */}
      <footer className="adhkar-cinema-controls">
        <div className="cinema-timeline-row">
          <span className="cinema-time-label">{formatMMSS(currentSec)}</span>
          <input
            type="range"
            min={0}
            max={Math.round(effectiveTotal)}
            value={Math.round(currentSec)}
            onChange={(e) => {
              const nextSec = Number(e.target.value);
              setCurrentSec(nextSec);
              if (audioRef.current) {
                audioRef.current.currentTime = nextSec;
              }
            }}
            className="cinema-seek-slider"
            style={{
              background: `linear-gradient(to left, #f5b938 ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
            }}
            aria-label="شريط تقديم وتأخير فيديو الأذكار"
          />
          <span className="cinema-time-label">{formatMMSS(effectiveTotal)}</span>
        </div>

        <div className="cinema-transport-buttons">
          <button
            type="button"
            className="cinema-step-btn"
            onClick={() => jumpToCue(activeCueIdx - 1)}
            disabled={activeCueIdx <= 0}
            aria-label="الذكر السابق"
          >
            <SkipForward size={18} />
          </button>

          <button
            type="button"
            id="btn-cinema-play-toggle"
            className="cinema-main-play-btn"
            onClick={togglePlayPause}
          >
            {isLoading ? (
              <Loader2 size={24} className="spin-icon" />
            ) : isPlaying ? (
              <Pause size={24} />
            ) : (
              <Play size={24} />
            )}
            <span>{isPlaying ? 'إِيقَافٌ مُؤَقَّت' : 'تَشْغِيلُ العَرْضِ المَرْئِيِّ'}</span>
          </button>

          <button
            type="button"
            className="cinema-step-btn"
            onClick={() => jumpToCue(activeCueIdx + 1)}
            disabled={activeCueIdx >= cues.length - 1}
            aria-label="الذكر التالي"
          >
            <SkipBack size={18} />
          </button>
        </div>
      </footer>
    </div>
  );
};
