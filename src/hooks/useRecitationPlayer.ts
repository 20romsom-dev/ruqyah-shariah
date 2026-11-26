import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { RECITERS, buildAyahAudioUrl } from '../data/reciters';
import type { ReciterInfo } from '../data/reciters';
import type { BookPageData } from '../utils/bookPaginator';
import { buildRecitationQueue } from '../utils/recitationQueue';
import type { RecitationQueueItem } from '../utils/recitationQueue';
import { updateSynchronizedWordsDOM } from '../components/SynchronizedWords';
import { soundEngine } from '../utils/soundEngine';

interface UseRecitationPlayerOptions {
  listeningEnabled: boolean;
  pages: BookPageData[];
  visiblePageNumbers: number[];
  countersRef: React.MutableRefObject<Record<string, number>>;
  onDecrementCounter: (id: string, target: number) => void;
  onEnsurePageVisible: (pageNumber1Based: number) => void;
}

function resolveItemAudioUrl(item: RecitationQueueItem, reciterFolder: string): string | null {
  if ((item.kind === 'quran_ayah' || item.kind === 'bismillah') && item.surahNumber && item.ayahNumber) {
    return buildAyahAudioUrl(reciterFolder, item.surahNumber, item.ayahNumber);
  }
  if (item.kind === 'dua_audio' && item.duaAudioUrl) {
    return item.duaAudioUrl;
  }
  return null;
}

export function useRecitationPlayer({
  listeningEnabled,
  pages,
  visiblePageNumbers,
  countersRef,
  onDecrementCounter,
  onEnsurePageVisible,
}: UseRecitationPlayerOptions) {
  const [reciterId, setReciterId] = useState<string>(() => {
    return localStorage.getItem('ruqyah_reciter_id') || RECITERS[0].id;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [includeDuas, setIncludeDuas] = useState<boolean>(true);
  const [repeatByCounter, setRepeatByCounter] = useState<boolean>(false);
  const [currentIdx, setCurrentIdx] = useState<number>(-1);
  const [activeUnitDomId, setActiveUnitDomId] = useState<string | null>(null);

  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const activeUnitRef = useRef<string | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const currentIdxRef = useRef<number>(-1);
  const repeatByCounterRef = useRef<boolean>(repeatByCounter);
  const listeningEnabledRef = useRef<boolean>(listeningEnabled);

  repeatByCounterRef.current = repeatByCounter;
  isPlayingRef.current = isPlaying;
  currentIdxRef.current = currentIdx;
  listeningEnabledRef.current = listeningEnabled;

  const reciter: ReciterInfo = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) || RECITERS[0],
    [reciterId]
  );

  const queue: RecitationQueueItem[] = useMemo(
    () => buildRecitationQueue(pages, includeDuas),
    [pages, includeDuas]
  );

  const queueRef = useRef<RecitationQueueItem[]>(queue);
  queueRef.current = queue;

  const reciterRef = useRef<ReciterInfo>(reciter);
  reciterRef.current = reciter;

  const setActiveUnit = useCallback((id: string | null) => {
    activeUnitRef.current = id;
    setActiveUnitDomId(id);
  }, []);

  const cleanupTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    cleanupTimers();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onplaying = null;
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setActiveUnit(null);
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = 'scaleX(0)';
    }
  }, [cleanupTimers, setActiveUnit]);

  // Immediately stop playback if user disables Listening Mode
  useEffect(() => {
    if (!listeningEnabled) {
      stopPlayback();
    }
  }, [listeningEnabled, stopPlayback]);

  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.preload = 'auto';
    preloadAudioRef.current = new Audio();
    preloadAudioRef.current.preload = 'auto';
    return () => {
      cleanupTimers();
      audioRef.current?.pause();
    };
  }, [cleanupTimers]);

  const applyGlobalFraction = useCallback(
    (item: RecitationQueueItem, globalFrac: number) => {
      const clamped = Math.max(0, Math.min(1, globalFrac));
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
      }

      let targetSpan = item.spans[0];
      for (const sp of item.spans) {
        if (clamped >= sp.startFrac && clamped <= sp.endFrac + 0.001) {
          targetSpan = sp;
          break;
        }
      }
      if (!targetSpan) return;

      if (activeUnitRef.current !== targetSpan.unitDomId) {
        setActiveUnit(targetSpan.unitDomId);
        onEnsurePageVisible(targetSpan.pageNumber);
      }

      const spanRange = Math.max(0.01, targetSpan.endFrac - targetSpan.startFrac);
      const localFrac = (clamped - targetSpan.startFrac) / spanRange;
      updateSynchronizedWordsDOM(targetSpan.unitDomId, localFrac);
    },
    [onEnsurePageVisible, setActiveUnit]
  );

  const playQueueIndex = useCallback(
    (idx: number) => {
      if (!listeningEnabledRef.current) return;
      const q = queueRef.current;
      if (idx < 0 || idx >= q.length) {
        stopPlayback();
        return;
      }

      cleanupTimers();
      const item = q[idx];
      setCurrentIdx(idx);
      setIsPlaying(true);

      const firstSpan = item.spans[0];
      if (firstSpan) {
        setActiveUnit(firstSpan.unitDomId);
        onEnsurePageVisible(firstSpan.pageNumber);
      }

      const handleItemFinished = () => {
        if (!listeningEnabledRef.current) return;

        if (item.counter) {
          const curRem =
            countersRef.current[item.counter.id] !== undefined
              ? countersRef.current[item.counter.id]
              : item.counter.target;

          if (curRem > 0) {
            onDecrementCounter(item.counter.id, item.counter.target);
            if (curRem === 1) {
              soundEngine.playCounterComplete();
            } else {
              soundEngine.playCounterTap();
            }

            if (repeatByCounterRef.current && curRem > 1) {
              playQueueIndex(item.blockFirstIdx);
              return;
            }
          }
        }

        playQueueIndex(idx + 1);
      };

      // Preload next MP3 (whether Sheikh Quranic MP3 or Neural Dua MP3!)
      const nextItem = q[idx + 1];
      if (nextItem && preloadAudioRef.current) {
        const nextUrl = resolveItemAudioUrl(nextItem, reciterRef.current.folder);
        if (nextUrl && nextItem.clipStartSec === undefined) {
          preloadAudioRef.current.src = nextUrl;
          preloadAudioRef.current.load();
        }
      }

      const url = resolveItemAudioUrl(item, reciterRef.current.folder);

      if (url && audioRef.current) {
        const audio = audioRef.current;
        const isClip = item.clipStartSec !== undefined && item.clipEndSec !== undefined;
        const clipStart = item.clipStartSec ?? 0;
        const clipEnd = item.clipEndSec ?? 0;
        const sameSrc = isClip && audio.src.endsWith(url) && !audio.ended;
        if (sameSrc) {
          // Continue the master recording seamlessly; seek only if we jumped.
          if (Math.abs(audio.currentTime - clipStart) > 1.8) audio.currentTime = clipStart;
        } else {
          setIsLoadingAudio(true);
          audio.src = url;
          if (isClip) {
            const seekOnce = () => {
              audio.currentTime = clipStart;
              audio.removeEventListener('loadedmetadata', seekOnce);
            };
            audio.addEventListener('loadedmetadata', seekOnce);
          } else {
            audio.currentTime = 0;
          }
        }

        let lastTick = 0;
        const syncLoop = (now: number) => {
          if (!isPlayingRef.current || currentIdxRef.current !== idx) return;
          if (now - lastTick >= 28) {
            lastTick = now;
            const dur = audio.duration;
            if (isClip) {
              if (audio.currentTime >= clipEnd - 0.05) {
                applyGlobalFraction(item, 1);
                audio.onended = null;
                handleItemFinished();
                return;
              }
              applyGlobalFraction(
                item,
                (audio.currentTime - clipStart) / Math.max(0.2, clipEnd - clipStart)
              );
            } else if (dur && Number.isFinite(dur) && dur > 0) {
              applyGlobalFraction(item, audio.currentTime / dur);
            }
          }
          rafRef.current = requestAnimationFrame(syncLoop);
        };

        audio.onplaying = () => {
          setIsLoadingAudio(false);
          if (rafRef.current === null) rafRef.current = requestAnimationFrame(syncLoop);
        };
        if (sameSrc && !audio.paused) {
          rafRef.current = requestAnimationFrame(syncLoop);
        }
        audio.onended = () => {
          applyGlobalFraction(item, 1);
          handleItemFinished();
        };
        audio.onerror = () => {
          setIsLoadingAudio(false);
          const wordCount = Math.max(4, item.arabicText.split(/\s+/).length);
          const estMs = wordCount * 380;
          const t0 = performance.now();
          fallbackTimerRef.current = window.setInterval(() => {
            const f = (performance.now() - t0) / estMs;
            if (f >= 1) {
              if (fallbackTimerRef.current) clearInterval(fallbackTimerRef.current);
              applyGlobalFraction(item, 1);
              handleItemFinished();
            } else {
              applyGlobalFraction(item, f);
            }
          }, 40);
        };

        audio.play().catch(() => {
          setIsLoadingAudio(false);
        });
        return;
      }

      // Pure pacer fallback if any text has no URL
      setIsLoadingAudio(false);
      const wordCount = Math.max(4, item.arabicText.split(/\s+/).length);
      const estDurationMs = Math.max(2200, wordCount * 360);
      const startTime = performance.now();
      fallbackTimerRef.current = window.setInterval(() => {
        const frac = (performance.now() - startTime) / estDurationMs;
        if (frac >= 1) {
          if (fallbackTimerRef.current) clearInterval(fallbackTimerRef.current);
          applyGlobalFraction(item, 1);
          handleItemFinished();
        } else {
          applyGlobalFraction(item, frac);
        }
      }, 40);
    },
    [
      applyGlobalFraction,
      cleanupTimers,
      countersRef,
      onDecrementCounter,
      onEnsurePageVisible,
      setActiveUnit,
      stopPlayback,
    ]
  );

  const togglePlayPause = useCallback(() => {
    if (!listeningEnabledRef.current) return;
    if (isPlaying) {
      cleanupTimers();
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    if (currentIdx >= 0 && currentIdx < queue.length) {
      const curItem = queue[currentIdx];
      const onVisible = curItem.spans.some((sp) => visiblePageNumbers.includes(sp.pageNumber));
      if (onVisible) {
        playQueueIndex(currentIdx);
        return;
      }
    }

    let targetIdx = 0;
    if (visiblePageNumbers.length > 0) {
      const minVis = Math.min(...visiblePageNumbers);
      const foundIdx = queue.findIndex((it) =>
        it.spans.some((sp) => sp.pageNumber >= minVis)
      );
      if (foundIdx >= 0) targetIdx = foundIdx;
    }
    playQueueIndex(targetIdx);
  }, [isPlaying, cleanupTimers, currentIdx, queue, visiblePageNumbers, playQueueIndex]);

  const playFromUnitDomId = useCallback(
    (unitDomId: string) => {
      if (!listeningEnabledRef.current) return;
      const foundIdx = queueRef.current.findIndex((it) =>
        it.spans.some((sp) => sp.unitDomId === unitDomId)
      );
      if (foundIdx >= 0) {
        playQueueIndex(foundIdx);
      }
    },
    [playQueueIndex]
  );

  const skipNextItem = useCallback(() => {
    if (!listeningEnabledRef.current) return;
    if (currentIdxRef.current + 1 < queueRef.current.length) {
      playQueueIndex(currentIdxRef.current + 1);
    }
  }, [playQueueIndex]);

  const skipPrevItem = useCallback(() => {
    if (!listeningEnabledRef.current) return;
    if (currentIdxRef.current > 0) {
      playQueueIndex(currentIdxRef.current - 1);
    }
  }, [playQueueIndex]);

  const changeReciter = useCallback(
    (newId: string) => {
      setReciterId(newId);
      localStorage.setItem('ruqyah_reciter_id', newId);
      const found = RECITERS.find((r) => r.id === newId);
      if (found) {
        reciterRef.current = found;
        if (isPlayingRef.current && currentIdxRef.current >= 0) {
          playQueueIndex(currentIdxRef.current);
        }
      }
    },
    [playQueueIndex]
  );

  const currentItem = currentIdx >= 0 && currentIdx < queue.length ? queue[currentIdx] : null;

  return {
    reciter,
    changeReciter,
    isPlaying,
    isLoadingAudio,
    currentItem,
    activeUnitDomId,
    includeDuas,
    setIncludeDuas,
    repeatByCounter,
    setRepeatByCounter,
    progressFillRef,
    togglePlayPause,
    stopPlayback,
    playFromUnitDomId,
    skipNextItem,
    skipPrevItem,
  };
}
