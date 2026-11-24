import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { RECITERS, buildAyahAudioUrl } from '../data/reciters';
import type { ReciterInfo } from '../data/reciters';
import type { BookPageData } from '../utils/bookPaginator';
import { buildRecitationQueue } from '../utils/recitationQueue';
import type { RecitationQueueItem } from '../utils/recitationQueue';
import { updateSynchronizedWordsDOM } from '../components/SynchronizedWords';
import { soundEngine } from '../utils/soundEngine';

interface UseRecitationPlayerOptions {
  pages: BookPageData[];
  visiblePageNumbers: number[]; // e.g. [5] in 1-page mode or [5, 6] in 2-page spread mode
  countersRef: React.MutableRefObject<Record<string, number>>;
  onDecrementCounter: (id: string, target: number) => void;
  onEnsurePageVisible: (pageNumber1Based: number) => void;
}

export function useRecitationPlayer({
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
  const duaTimerRef = useRef<number | null>(null);
  const activeUnitRef = useRef<string | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const currentIdxRef = useRef<number>(-1);
  const repeatByCounterRef = useRef<boolean>(repeatByCounter);

  repeatByCounterRef.current = repeatByCounter;
  isPlayingRef.current = isPlaying;
  currentIdxRef.current = currentIdx;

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
    if (duaTimerRef.current !== null) {
      window.clearInterval(duaTimerRef.current);
      duaTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const stopPlayback = useCallback(() => {
    cleanupTimers();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setActiveUnit(null);
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = 'scaleX(0)';
    }
  }, [cleanupTimers, setActiveUnit]);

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

      // Find which span (page segment) owns this fraction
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
        // Check counter auto-decrement & optional loop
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

            // If user enabled automatic Ruqyah counter repetition, repeat from start of this block!
            if (repeatByCounterRef.current && curRem > 1) {
              playQueueIndex(item.blockFirstIdx);
              return;
            }
          }
        }

        // Advance to next item in the book!
        playQueueIndex(idx + 1);
      };

      // Preload next Quranic MP3 seamlessly
      const nextItem = q[idx + 1];
      if (
        nextItem &&
        (nextItem.kind === 'quran_ayah' || nextItem.kind === 'bismillah') &&
        nextItem.surahNumber &&
        nextItem.ayahNumber &&
        preloadAudioRef.current
      ) {
        preloadAudioRef.current.src = buildAyahAudioUrl(
          reciterRef.current.folder,
          nextItem.surahNumber,
          nextItem.ayahNumber
        );
        preloadAudioRef.current.load();
      }

      // CASE 1: Studio Sheikh MP3 for Quranic Ayah / Bismillah
      if (
        (item.kind === 'quran_ayah' || item.kind === 'bismillah') &&
        item.surahNumber &&
        item.ayahNumber &&
        audioRef.current
      ) {
        const audio = audioRef.current;
        const url = buildAyahAudioUrl(
          reciterRef.current.folder,
          item.surahNumber,
          item.ayahNumber
        );
        setIsLoadingAudio(true);
        audio.src = url;
        audio.currentTime = 0;

        let lastTick = 0;
        const syncLoop = (now: number) => {
          if (!isPlayingRef.current || currentIdxRef.current !== idx) return;
          if (now - lastTick >= 32) {
            lastTick = now;
            const dur = audio.duration;
            if (dur && Number.isFinite(dur) && dur > 0) {
              applyGlobalFraction(item, audio.currentTime / dur);
            }
          }
          rafRef.current = requestAnimationFrame(syncLoop);
        };

        audio.onplaying = () => {
          setIsLoadingAudio(false);
          rafRef.current = requestAnimationFrame(syncLoop);
        };
        audio.onended = () => {
          applyGlobalFraction(item, 1);
          handleItemFinished();
        };
        audio.onerror = () => {
          setIsLoadingAudio(false);
          // Fallback to paced reading if network offline
          const wordCount = Math.max(4, item.arabicText.split(/\s+/).length);
          const estMs = wordCount * 420;
          const t0 = performance.now();
          duaTimerRef.current = window.setInterval(() => {
            const f = (performance.now() - t0) / estMs;
            if (f >= 1) {
              if (duaTimerRef.current) clearInterval(duaTimerRef.current);
              applyGlobalFraction(item, 1);
              handleItemFinished();
            } else {
              applyGlobalFraction(item, f);
            }
          }, 45);
        };

        audio.play().catch(() => {
          setIsLoadingAudio(false);
        });
        return;
      }

      // CASE 2: Dua Supplication Paragraph (Arabic SpeechSynthesis + Synchronized Word Pacer)
      setIsLoadingAudio(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }

      const cleanSpeechText = item.arabicText.replace(/[«»﴿﴾۞✦❖]/g, '');
      const wordCount = Math.max(4, cleanSpeechText.trim().split(/\s+/).length);
      const estDurationMs = Math.max(2400, wordCount * 360);
      const startTime = performance.now();
      let finished = false;

      const finishOnce = () => {
        if (finished) return;
        finished = true;
        if (duaTimerRef.current !== null) {
          clearInterval(duaTimerRef.current);
          duaTimerRef.current = null;
        }
        applyGlobalFraction(item, 1);
        handleItemFinished();
      };

      let usingSpeechVoice = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const voices = window.speechSynthesis.getVoices();
          const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
          if (arVoice) {
            usingSpeechVoice = true;
            const utter = new SpeechSynthesisUtterance(cleanSpeechText);
            utter.voice = arVoice;
            utter.lang = arVoice.lang;
            utter.rate = 0.92;
            utter.onend = () => finishOnce();
            utter.onerror = () => finishOnce();
            window.speechSynthesis.speak(utter);
          }
        } catch {
          usingSpeechVoice = false;
        }
      }

      duaTimerRef.current = window.setInterval(() => {
        const elapsed = performance.now() - startTime;
        const frac = elapsed / estDurationMs;
        if (frac >= 1 && !usingSpeechVoice) {
          finishOnce();
        } else {
          applyGlobalFraction(item, Math.min(0.98, frac));
        }
      }, 40);
    },
    [applyGlobalFraction, cleanupTimers, countersRef, onDecrementCounter, onEnsurePageVisible, setActiveUnit, stopPlayback]
  );

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      cleanupTimers();
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    // If paused on an active item that is on one of the currently visible pages, resume!
    if (currentIdx >= 0 && currentIdx < queue.length) {
      const curItem = queue[currentIdx];
      const onVisible = curItem.spans.some((sp) => visiblePageNumbers.includes(sp.pageNumber));
      if (onVisible) {
        playQueueIndex(currentIdx);
        return;
      }
    }

    // Otherwise start from the FIRST playable item on the currently visible page(s),
    // or from item 0 if currently on Front Cover!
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
    if (currentIdxRef.current + 1 < queueRef.current.length) {
      playQueueIndex(currentIdxRef.current + 1);
    }
  }, [playQueueIndex]);

  const skipPrevItem = useCallback(() => {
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
