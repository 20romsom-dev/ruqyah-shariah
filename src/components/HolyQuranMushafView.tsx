import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  LayoutGrid,
  List,
  Search,
  DownloadCloud,
  Palette,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Repeat,
  Repeat1,
  Mic2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  Check,
  Sparkles,
  Sun,
  Moon,
  Columns2,
  FileText,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RECITERS, type ReciterInfo } from '../data/reciters';
import type { FlipStyleId } from '../data/themes';
import {
  loadFullMushafIndex,
  type BuiltMushafIndex,
  type MushafAyahEntry,
} from '../utils/mushafTypes';
import {
  resolveMushafAudioPlayableUrl,
  getReciterOfflineMeta,
} from '../utils/offlineQuranAudio';
import {
  MushafPageSurface,
  type MushafEditionId,
  type MushafSurfaceTone,
} from './MushafPageSurface';
import { MushafNavigatorModal } from './MushafNavigatorModal';
import { MushafOfflineModal } from './MushafOfflineModal';
import { updateSynchronizedWordsDOM } from './SynchronizedWords';
import { soundEngine } from '../utils/soundEngine';
import { toArabicDigits } from '../utils/arabicNumerals';

export type AyahRepeatOption = 1 | 2 | 3 | 5 | 7 | -1; // -1 = infinite loop
export type SurahRepeatOption = 1 | 2 | 3 | -1; // -1 = infinite loop

const MUSHAF_EDITIONS: {
  id: MushafEditionId;
  titleAr: string;
  badgeAr: string;
  descAr: string;
}[] = [
  {
    id: 'madani-emerald',
    titleAr: 'المُصْحَفُ المَدَنِيُّ (طَبْعَةُ المَدِينَةِ النَّبَوِيَّةِ)',
    badgeAr: 'مَدَنِيّ • أَخْضَرُ وَذَهَبِيّ',
    descAr: 'ورق كريمي أصيل بإطار أخضر زمردي وزخارف ذهبية على غرار مصحف مجمع الملك فهد بالمدينة المنورة.',
  },
  {
    id: 'makki-gold',
    titleAr: 'المُصْحَفُ المَكِّيُّ الذَّهَبِيُّ (طَبْعَةُ الحَرَمِ المَكِّيِّ)',
    badgeAr: 'مَكِّيّ • كِسْوَةُ الكَعْبَةِ وَالذَّهَب',
    descAr: 'رقّ عاجي دافئ بإطار مذهّب فخم مستوحى من نقوش كسوة الكعبة المشرفة وحزامها الذهبي.',
  },
  {
    id: 'shami-cream',
    titleAr: 'المُصْحَفُ الشَّامِيُّ الأَزْهَرِيُّ التُّرَاثِيُّ',
    badgeAr: 'تُرَاثِيّ • عُنَّابِيّ وَلازَوَرْدِيّ',
    descAr: 'تصميم المصاحف الشامية والأزهرية الكلاسيكية بترويسات ياقوتية وحبر أسود فاحم عالي الوضوح.',
  },
  {
    id: 'night-haramain',
    titleAr: 'مُصْحَفُ القِيَامِ اللَّيْلِيِّ المُرِيحِ لِلْعَيْنِ',
    badgeAr: 'لَيْلِيّ • كُحْلِيّ مَلَكِيّ وَذَهَب',
    descAr: 'خلفية داكنة هادئة لقيام الليل وتلاوة السحر مع حروف قرآنية ناصعة وإطار ذهبي مريح للبصر.',
  },
];

interface MushafQueueItem {
  domId: string;
  isBismillah: boolean;
  surahNumber: number;
  surahName: string;
  ayahNumber: number; // for Bismillah, audio uses 1:1
  page: number;
}

interface HolyQuranMushafViewProps {
  isTwoPage: boolean;
  compactLandscape?: boolean;
  mushafTone: MushafSurfaceTone;
  onToggleMushafTone: () => void;
  onToggleSpread: () => void;
  initialJumpPage?: number | null;
  onConsumedInitialJumpPage?: () => void;
  flipStyle: FlipStyleId;
  onBackToLibrary: () => void;
  onOpenAppearance: () => void;
}

const AYAH_REPEAT_CYCLE: AyahRepeatOption[] = [1, 2, 3, 5, 7, -1];
const SURAH_REPEAT_CYCLE: SurahRepeatOption[] = [1, 2, 3, -1];

function formatRepeatBadge(val: number): string {
  if (val === -1) return '∞';
  return `${toArabicDigits(val)}×`;
}

export const HolyQuranMushafView: React.FC<HolyQuranMushafViewProps> = ({
  isTwoPage,
  compactLandscape = false,
  mushafTone,
  onToggleMushafTone,
  onToggleSpread,
  initialJumpPage = null,
  onConsumedInitialJumpPage,
  flipStyle,
  onBackToLibrary,
  onOpenAppearance,
}) => {
  const [mushafIndex, setMushafIndex] = useState<BuiltMushafIndex | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Position 0 = Front Cover, 1..604 (or 1..302 in 2-page spread), maxPos = Back Cover
  const [position, setPosition] = useState<number>(() => {
    if (initialJumpPage && initialJumpPage >= 1 && initialJumpPage <= 604) {
      return isTwoPage ? Math.ceil(initialJumpPage / 2) : initialJumpPage;
    }
    const savedPage = Number(localStorage.getItem('mushaf_last_page_v1') || '0');
    if (savedPage > 0) {
      return isTwoPage ? Math.ceil(savedPage / 2) : savedPage;
    }
    return 0;
  });

  const [mushafEdition, setMushafEdition] = useState<MushafEditionId>(() => {
    const saved = localStorage.getItem('mushaf_edition_style_v1') as MushafEditionId | null;
    return saved || 'madani-emerald';
  });

  const [tajweedColors, setTajweedColors] = useState<boolean>(() => {
    return localStorage.getItem('mushaf_tajweed_colors_v1') !== 'false';
  });

  // Elderly Comfort Zoom (1.0 = 100% zero-scroll fit .. 2.2 = 220% extra-large crisp Quranic script!)
  const [mushafZoom, setMushafZoom] = useState<number>(() => {
    const saved = Number(localStorage.getItem('mushaf_zoom_scale_v1') || '1');
    return Number.isFinite(saved) && saved >= 1 && saved <= 2.2 ? saved : 1;
  });
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });

  const updateMushafZoom = useCallback((nextVal: number) => {
    const clamped = Math.max(1, Math.min(2.2, Number(nextVal.toFixed(2))));
    setMushafZoom(clamped);
    try {
      localStorage.setItem('mushaf_zoom_scale_v1', String(clamped));
    } catch {
      // ignore
    }
  }, []);

  // Modals & Highlights
  const [navOpen, setNavOpen] = useState<boolean>(false);
  const [navTab, setNavTab] = useState<'surahs' | 'juz' | 'hizb' | 'search'>('surahs');
  const [offlineModalOpen, setOfflineModalOpen] = useState<boolean>(false);
  const [reciterModalOpen, setReciterModalOpen] = useState<boolean>(false);
  const [editionModalOpen, setEditionModalOpen] = useState<boolean>(false);
  const [searchHighlightDomId, setSearchHighlightDomId] = useState<string | null>(null);
  const searchHighlightTimerRef = useRef<number | null>(null);

  // Reciter & Repeat Controls
  const [reciterId, setReciterId] = useState<string>(
    () => localStorage.getItem('ruqyah_reciter_id') || RECITERS[0].id
  );
  const [ayahRepeat, setAyahRepeat] = useState<AyahRepeatOption>(1);
  const [surahRepeat, setSurahRepeat] = useState<SurahRepeatOption>(1);
  const [cacheVersion, setCacheVersion] = useState<number>(0);

  // Playback State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [activeUnitDomId, setActiveUnitDomId] = useState<string | null>(null);
  const [currentTrackLabel, setCurrentTrackLabel] = useState<string>('');

  const reciter: ReciterInfo = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) || RECITERS[0],
    [reciterId]
  );

  const cachedSurahsSet = useMemo(() => {
    const meta = getReciterOfflineMeta(reciter.folder);
    return new Set<number>(meta.cachedSurahs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciter.folder, cacheVersion]);

  useEffect(() => {
    let mounted = true;
    loadFullMushafIndex()
      .then((idx) => {
        if (mounted) setMushafIndex(idx);
      })
      .catch((err) => {
        if (mounted) setLoadError(err instanceof Error ? err.message : 'تعذر تحميل المصحف');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const totalPages = 604;
  const maxPosition = isTwoPage ? Math.ceil(totalPages / 2) + 1 : totalPages + 1;

  // Keep page synced when rotating between 1-page portrait and 2-page spread
  const prevIsTwoPageRef = useRef<boolean>(isTwoPage);
  useEffect(() => {
    if (prevIsTwoPageRef.current !== isTwoPage) {
      const wasTwo = prevIsTwoPageRef.current;
      prevIsTwoPageRef.current = isTwoPage;
      setPosition((prev) => {
        if (prev <= 0) return 0;
        const prevMax = wasTwo ? 303 : 605;
        if (prev >= prevMax) return isTwoPage ? 303 : 605;
        const mushafPage = wasTwo ? (prev - 1) * 2 + 1 : prev;
        return isTwoPage ? Math.ceil(mushafPage / 2) : mushafPage;
      });
    }
  }, [isTwoPage]);

  // Save current Mushaf page
  useEffect(() => {
    if (position > 0 && position < maxPosition) {
      const p1 = isTwoPage ? (position - 1) * 2 + 1 : position;
      localStorage.setItem('mushaf_last_page_v1', String(p1));
    }
  }, [position, maxPosition, isTwoPage]);

  // Build full 6,348-item Mushaf playback queue once when index loads
  const mushafQueue: MushafQueueItem[] = useMemo(() => {
    if (!mushafIndex) return [];
    const q: MushafQueueItem[] = [];
    for (const a of mushafIndex.flatAyahs) {
      if (a.isSurahStart && a.surahNumber !== 1 && a.surahNumber !== 9) {
        q.push({
          domId: `mushaf_bism_${a.surahNumber}`,
          isBismillah: true,
          surahNumber: a.surahNumber,
          surahName: a.surahName,
          ayahNumber: 1,
          page: a.page,
        });
      }
      q.push({
        domId: `mushaf_${a.surahNumber}_${a.ayahNumber}`,
        isBismillah: false,
        surahNumber: a.surahNumber,
        surahName: a.surahName,
        ayahNumber: a.ayahNumber,
        page: a.page,
      });
    }
    return q;
  }, [mushafIndex]);

  // =========================================================================
  // 120FPS GPU PAGE-FLIP ENGINE FOR MUSHAF
  // =========================================================================
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const flippingLeafRef = useRef<HTMLDivElement | null>(null);
  const underShadowARef = useRef<HTMLDivElement | null>(null);
  const underShadowBRef = useRef<HTMLDivElement | null>(null);
  const sheenFrontRef = useRef<HTMLDivElement | null>(null);
  const sheenBackRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef<number>(0);
  const flipDirRef = useRef<'next' | 'prev' | null>(null);
  const isSettlingRef = useRef<boolean>(false);
  const flipRafRef = useRef<number | null>(null);
  const positionRef = useRef<number>(position);
  positionRef.current = position;

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedDir: null as 'next' | 'prev' | null,
    width: 340,
  });

  const stopFlipRaf = () => {
    if (flipRafRef.current !== null) {
      cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
  };

  const applyGpuProgress = useCallback(
    (dir: 'next' | 'prev', p: number) => {
      progressRef.current = p;
      const leaf = flippingLeafRef.current;
      if (!leaf) return;
      const sinS = Math.sin(p * Math.PI);

      if (!isTwoPage) {
        if (flipStyle === 'slide') {
          const tx = dir === 'next' ? p * 102 : (1 - p) * 102;
          leaf.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0)`;
          leaf.style.opacity = '1';
        } else if (flipStyle === 'stack') {
          const k = dir === 'next' ? p : 1 - p;
          leaf.style.transform = `translate3d(${(k * 106).toFixed(2)}%, ${(-k * 14).toFixed(1)}px, 0) scale(${(1 - k * 0.08).toFixed(3)})`;
          leaf.style.opacity = (k > 0.8 ? Math.max(0, (1 - k) / 0.2) : 1).toFixed(3);
        } else if (flipStyle === 'fade') {
          const k = dir === 'next' ? 1 - p : p;
          leaf.style.transform = `translate3d(0,0,0) scale(${(0.982 + k * 0.018).toFixed(3)})`;
          leaf.style.opacity = k.toFixed(3);
        } else {
          const deg = dir === 'next' ? p * 172 : (1 - p) * 172;
          const op =
            dir === 'next'
              ? p > 0.84
                ? Math.max(0, (1 - p) / 0.16)
                : 1
              : p < 0.14
                ? p / 0.14
                : 1;
          leaf.style.transform = `perspective(1900px) translate3d(0,0,0) rotateY(${deg.toFixed(2)}deg)`;
          leaf.style.opacity = op.toFixed(3);
          if (underShadowARef.current) {
            underShadowARef.current.style.opacity = (
              (dir === 'next' ? 1 - p : p) * 0.4
            ).toFixed(3);
          }
          if (sheenFrontRef.current) {
            sheenFrontRef.current.style.opacity = (sinS * 0.36).toFixed(3);
          }
        }
      } else {
        if (flipStyle === 'slide') {
          const tx = dir === 'next' ? p * 100 : -p * 100;
          leaf.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0)`;
          leaf.style.opacity = Math.max(0, 1 - p * 0.85).toFixed(3);
        } else if (flipStyle === 'fade') {
          leaf.style.transform = 'translate3d(0,0,0)';
          leaf.style.opacity = Math.max(0, 1 - p).toFixed(3);
        } else {
          const deg = dir === 'next' ? p * 180 : -p * 180;
          leaf.style.transform = `perspective(2400px) translate3d(0,0,0) rotateY(${deg.toFixed(2)}deg)`;
          leaf.style.opacity = '1';
          if (underShadowARef.current) underShadowARef.current.style.opacity = ((1 - p) * 0.38).toFixed(3);
          if (underShadowBRef.current) underShadowBRef.current.style.opacity = (p * 0.38).toFixed(3);
          if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = (sinS * 0.34).toFixed(3);
          if (sheenBackRef.current) sheenBackRef.current.style.opacity = (sinS * 0.34).toFixed(3);
        }
      }
    },
    [isTwoPage, flipStyle]
  );

  useEffect(() => {
    if (flipDir) applyGpuProgress(flipDir, progressRef.current);
  }, [flipDir, applyGpuProgress]);

  const settleFlip = useCallback(
    (direction: 'next' | 'prev', fromP: number, target: 0 | 1) => {
      stopFlipRaf();
      isSettlingRef.current = true;
      flipDirRef.current = direction;
      progressRef.current = fromP;
      setFlipDir(direction);

      const dist = Math.abs(target - fromP);
      const duration = Math.max(180, Math.min(380, dist * 370));
      const start = performance.now();

      if (target === 1) {
        const curPos = positionRef.current;
        const isCover = curPos === 0 || curPos === maxPosition;
        soundEngine.playPageFlip(direction, isCover);
      }

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        applyGpuProgress(direction, fromP + (target - fromP) * eased);

        if (t < 1) {
          flipRafRef.current = requestAnimationFrame(tick);
        } else {
          flipRafRef.current = null;
          isSettlingRef.current = false;
          flipDirRef.current = null;
          progressRef.current = 0;
          setFlipDir(null);
          if (target === 1) {
            const nextPos = direction === 'next' ? positionRef.current + 1 : positionRef.current - 1;
            setPosition(Math.max(0, Math.min(maxPosition, nextPos)));
          }
        }
      };

      flipRafRef.current = requestAnimationFrame(tick);
    },
    [applyGpuProgress, maxPosition]
  );

  const animateToMushafPage = useCallback(
    (page1to604: number) => {
      const clampedPage = Math.max(1, Math.min(604, page1to604));
      const targetPos = isTwoPage ? Math.ceil(clampedPage / 2) : clampedPage;
      const cur = positionRef.current;
      if (targetPos === cur) return;
      if (isSettlingRef.current) {
        stopFlipRaf();
        isSettlingRef.current = false;
        setFlipDir(null);
        setPosition(targetPos);
        return;
      }
      if (targetPos === cur + 1) {
        settleFlip('next', 0.01, 1);
      } else if (targetPos === cur - 1) {
        settleFlip('prev', 0.01, 1);
      } else {
        soundEngine.playPageFlip(targetPos > cur ? 'next' : 'prev', cur === 0);
        setPosition(targetPos);
      }
    },
    [isTwoPage, settleFlip]
  );

  const triggerNext = useCallback(() => {
    if (positionRef.current >= maxPosition || isSettlingRef.current) return;
    settleFlip('next', 0.01, 1);
  }, [maxPosition, settleFlip]);

  const triggerPrev = useCallback(() => {
    if (positionRef.current <= 0 || isSettlingRef.current) return;
    settleFlip('prev', 0.01, 1);
  }, [settleFlip]);

  // =========================================================================
  // SYNCHRONIZED MUSHAF AUDIO ENGINE + AYAH/SURAH REPEAT + OFFLINE PLAYBACK
  // =========================================================================
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const syncRafRef = useRef<number | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const currentQIdxRef = useRef<number>(-1);
  const ayahPassRef = useRef<number>(1);
  const surahPassRef = useRef<number>(1);
  const isPlayingRef = useRef<boolean>(false);
  const ayahRepeatRef = useRef<AyahRepeatOption>(ayahRepeat);
  const surahRepeatRef = useRef<SurahRepeatOption>(surahRepeat);
  const reciterRef = useRef<ReciterInfo>(reciter);
  const mushafQueueRef = useRef<MushafQueueItem[]>(mushafQueue);

  ayahRepeatRef.current = ayahRepeat;
  surahRepeatRef.current = surahRepeat;
  reciterRef.current = reciter;
  mushafQueueRef.current = mushafQueue;
  isPlayingRef.current = isPlaying;

  const stopSyncRaf = () => {
    if (syncRafRef.current !== null) {
      cancelAnimationFrame(syncRafRef.current);
      syncRafRef.current = null;
    }
  };

  const stopAudio = useCallback(() => {
    stopSyncRaf();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setActiveUnitDomId(null);
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = 'scaleX(0)';
    }
  }, []);

  useEffect(() => {
    if (initialJumpPage && initialJumpPage >= 1 && initialJumpPage <= 604) {
      const targetPos = isTwoPage ? Math.ceil(initialJumpPage / 2) : initialJumpPage;
      setPosition(targetPos);
      localStorage.setItem('mushaf_last_page_v1', String(initialJumpPage));
      onConsumedInitialJumpPage?.();
    }
  }, [initialJumpPage, isTwoPage, onConsumedInitialJumpPage]);

  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.preload = 'auto';
    const onGlobalStop = () => stopAudio();
    window.addEventListener('ruqyah-stop-all-audio', onGlobalStop);
    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onGlobalStop);
      stopFlipRaf();
      stopAudio();
    };
  }, [stopAudio]);

  const mp3QuranTimingsCacheRef = useRef<
    Map<number, Array<{ ayah: number; start_time: number; end_time: number }>>
  >(new Map());
  const activeTimedSurahUrlRef = useRef<string>('');

  const getMp3QuranAyahTiming = useCallback(
    async (surahNum: number, ayahNum: number): Promise<{ startSec: number; endSec: number } | null> => {
      try {
        let arr = mp3QuranTimingsCacheRef.current.get(surahNum);
        if (!arr) {
          const resp = await fetch(
            `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahNum}&read=259`
          );
          if (!resp.ok) return null;
          arr = await resp.json();
          if (Array.isArray(arr)) {
            mp3QuranTimingsCacheRef.current.set(surahNum, arr);
          }
        }
        const entry = arr?.find((x) => Number(x.ayah) === ayahNum);
        if (!entry) return null;
        return {
          startSec: Math.max(0, Number(entry.start_time) / 1000),
          endSec: Math.max(0.2, Number(entry.end_time) / 1000),
        };
      } catch {
        return null;
      }
    },
    []
  );

  const playQueueAtIndex = useCallback(
    async (idx: number, resetAyahPass = true, resetSurahPass = false) => {
      const q = mushafQueueRef.current;
      if (idx < 0 || idx >= q.length) {
        stopAudio();
        return;
      }

      stopSyncRaf();
      const item = q[idx];
      currentQIdxRef.current = idx;
      if (resetAyahPass) ayahPassRef.current = 1;
      if (resetSurahPass) surahPassRef.current = 1;

      setIsPlaying(true);
      setIsLoadingAudio(true);
      setActiveUnitDomId(item.domId);
      setCurrentTrackLabel(
        item.isBismillah
          ? `${item.surahName} • البسملة`
          : `${item.surahName} • الآية ${toArabicDigits(item.ayahNumber)}`
      );

      // Auto-flip Mushaf page if verse is on another page!
      animateToMushafPage(item.page);

      // Auto-scroll active verse softly into view inside the Mushaf frame if needed
      window.setTimeout(() => {
        const domEl = document.getElementById(item.domId);
        domEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 160);

      const audioSurah = item.isBismillah ? 1 : item.surahNumber;
      const audioAyah = item.isBismillah ? 1 : item.ayahNumber;
      const isTimedFullSurahReciter = reciterRef.current.folder.startsWith('mp3quran:');

      const [playableUrl, timingWindow] = await Promise.all([
        resolveMushafAudioPlayableUrl(reciterRef.current.folder, audioSurah, audioAyah),
        isTimedFullSurahReciter
          ? getMp3QuranAyahTiming(audioSurah, audioAyah)
          : Promise.resolve(null),
      ]);

      // Guard if user switched tracks while resolving CacheStorage blob or timing
      if (currentQIdxRef.current !== idx) return;

      const audio = audioRef.current;
      if (!audio) return;

      const finishCurrentAyah = () => {
        stopSyncRaf();
        updateSynchronizedWordsDOM(item.domId, 1);

        // 1. Check Ayah Repeat (skip repeating standalone Bismillah)
        const targetAyahRep = ayahRepeatRef.current;
        if (
          !item.isBismillah &&
          (targetAyahRep === -1 || ayahPassRef.current < targetAyahRep)
        ) {
          ayahPassRef.current += 1;
          playQueueAtIndex(idx, false, false);
          return;
        }

        // 2. Check Surah Repeat when finishing the last Ayah of the current Surah!
        const nextItem = q[idx + 1];
        const isEndOfSurah = !nextItem || nextItem.surahNumber !== item.surahNumber;
        const targetSurahRep = surahRepeatRef.current;

        if (
          isEndOfSurah &&
          (targetSurahRep === -1 || surahPassRef.current < targetSurahRep)
        ) {
          surahPassRef.current += 1;
          const firstIdxOfSurah = q.findIndex(
            (x) => x.surahNumber === item.surahNumber
          );
          if (firstIdxOfSurah >= 0) {
            playQueueAtIndex(firstIdxOfSurah, true, false);
            return;
          }
        }

        // 3. Advance naturally to the next Ayah (auto-flips to next page if needed!)
        if (idx + 1 < q.length) {
          playQueueAtIndex(idx + 1, true, isEndOfSurah);
        } else {
          stopAudio();
        }
      };

      const reusingSameTimedSurah =
        isTimedFullSurahReciter &&
        timingWindow &&
        activeTimedSurahUrlRef.current === playableUrl &&
        audio.readyState >= 1;

      if (!reusingSameTimedSurah) {
        activeTimedSurahUrlRef.current = isTimedFullSurahReciter ? playableUrl : '';
        audio.src = playableUrl;
      }

      if (timingWindow) {
        const seekToStart = () => {
          try {
            audio.currentTime = timingWindow.startSec;
          } catch {
            // ignore
          }
        };
        if (reusingSameTimedSurah) {
          seekToStart();
        } else {
          audio.onloadedmetadata = seekToStart;
        }
      } else {
        audio.onloadedmetadata = null;
      }

      let lastFollowSnapMs = 0;
      let timedFinished = false;
      const syncLoop = () => {
        if (!audio || audio.paused) return;
        const dur = audio.duration;
        if (timingWindow) {
          const curT = audio.currentTime;
          if (curT >= timingWindow.endSec - 0.05 && !timedFinished) {
            timedFinished = true;
            finishCurrentAyah();
            return;
          }
          const span = Math.max(0.2, timingWindow.endSec - timingWindow.startSec);
          const frac = Math.min(1, Math.max(0, (curT - timingWindow.startSec) / span));
          if (progressFillRef.current) {
            progressFillRef.current.style.transform = `scaleX(${frac.toFixed(4)})`;
          }
          updateSynchronizedWordsDOM(item.domId, frac);
        } else if (dur && Number.isFinite(dur) && dur > 0) {
          const frac = Math.min(1, Math.max(0, audio.currentTime / dur));
          if (progressFillRef.current) {
            progressFillRef.current.style.transform = `scaleX(${frac.toFixed(4)})`;
          }
          const expectedPos = isTwoPage ? Math.ceil(item.page / 2) : item.page;
          const nowMs = performance.now();
          if (
            positionRef.current !== expectedPos &&
            !isSettlingRef.current &&
            !dragRef.current.active &&
            nowMs - lastFollowSnapMs > 900
          ) {
            lastFollowSnapMs = nowMs;
            animateToMushafPage(item.page);
          }
          updateSynchronizedWordsDOM(item.domId, frac);
        }
        syncRafRef.current = requestAnimationFrame(syncLoop);
      };

      audio.onplaying = () => {
        setIsLoadingAudio(false);
        stopSyncRaf();
        syncRafRef.current = requestAnimationFrame(syncLoop);
      };

      audio.onended = () => {
        if (!timedFinished) {
          timedFinished = true;
          finishCurrentAyah();
        }
      };

      audio.onerror = () => {
        stopSyncRaf();
        setIsLoadingAudio(false);
        setIsPlaying(false);
      };

      audio.play().catch(() => {
        setIsLoadingAudio(false);
        setIsPlaying(false);
      });
    },
    [
      animateToMushafPage,
      getMp3QuranAyahTiming,
      isTwoPage,
      stopAudio,
      stopSyncRaf,
    ]
  );

  const handleTogglePlayPause = () => {
    const q = mushafQueueRef.current;
    if (q.length === 0) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      stopSyncRaf();
      setIsPlaying(false);
      return;
    }

    if (currentQIdxRef.current >= 0 && audioRef.current && audioRef.current.src) {
      const curItem = q[currentQIdxRef.current];
      const expectedPos = curItem
        ? isTwoPage
          ? Math.ceil(curItem.page / 2)
          : curItem.page
        : -1;
      // Resume if still on same page, OR snap back to the paused verse's page so it's always visible!
      if (curItem && positionRef.current !== expectedPos) {
        animateToMushafPage(curItem.page);
      }
      setIsPlaying(true);
      audioRef.current.play().catch(() => setIsPlaying(false));
      return;
    }

    // Start from the first visible Mushaf page!
    const startPage =
      position <= 0 || position >= maxPosition
        ? 1
        : isTwoPage
          ? (position - 1) * 2 + 1
          : position;
    const startIdx = q.findIndex((x) => x.page >= startPage);
    playQueueAtIndex(startIdx >= 0 ? startIdx : 0, true, true);
  };

  const handleSelectAyahOnPage = useCallback(
    (ayah: MushafAyahEntry, isBismillah = false) => {
      const targetDomId = isBismillah
        ? `mushaf_bism_${ayah.surahNumber}`
        : `mushaf_${ayah.surahNumber}_${ayah.ayahNumber}`;
      const idx = mushafQueueRef.current.findIndex((x) => x.domId === targetDomId);
      if (idx >= 0) {
        playQueueAtIndex(idx, true, true);
      }
    },
    [playQueueAtIndex]
  );

  const handleChangeReciter = (newId: string) => {
    setReciterId(newId);
    localStorage.setItem('ruqyah_reciter_id', newId);
    setReciterModalOpen(false);
    const found = RECITERS.find((r) => r.id === newId);
    if (found) {
      reciterRef.current = found;
      if (isPlayingRef.current && currentQIdxRef.current >= 0) {
        playQueueAtIndex(currentQIdxRef.current, false, false);
      }
    }
  };

  // Pointer swipe handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSettlingRef.current) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input, select')) return;

    const rect = containerRef.current?.getBoundingClientRect();
    const width = rect ? (isTwoPage ? rect.width * 0.52 : rect.width * 0.82) : 340;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lockedDir: null,
      width: Math.max(160, width),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId || isSettlingRef.current) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (!d.lockedDir) {
      if (Math.abs(dx) < 12) return;
      if (Math.abs(dy) > Math.abs(dx) * 0.95) {
        d.active = false;
        return;
      }
      const curPos = positionRef.current;
      if (curPos === 0 && curPos < maxPosition) d.lockedDir = 'next';
      else if (curPos === maxPosition && curPos > 0) d.lockedDir = 'prev';
      else if (dx > 0 && curPos < maxPosition) d.lockedDir = 'next';
      else if (dx < 0 && curPos > 0) d.lockedDir = 'prev';
      else {
        d.active = false;
        return;
      }

      e.currentTarget.setPointerCapture?.(e.pointerId);
      flipDirRef.current = d.lockedDir;
      progressRef.current = 0.02;
      setFlipDir(d.lockedDir);
    }

    const curPos = positionRef.current;
    const effectiveDx =
      curPos === 0 || curPos === maxPosition
        ? Math.abs(dx)
        : d.lockedDir === 'next'
          ? Math.max(0, dx)
          : Math.max(0, -dx);

    const prog = Math.min(0.96, Math.max(0.01, effectiveDx / d.width));
    applyGpuProgress(d.lockedDir, prog);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    d.active = false;
    if (!d.lockedDir || !flipDirRef.current) return;

    const dt = Math.max(16, performance.now() - d.startTime);
    const velocity = Math.abs(e.clientX - d.startX) / dt;
    const shouldComplete = progressRef.current > 0.16 || velocity > 0.36;
    settleFlip(d.lockedDir, progressRef.current, shouldComplete ? 1 : 0);
  };

  const handleJumpToAyahAndHighlight = useCallback(
    (ayah: MushafAyahEntry) => {
      const domId = `mushaf_${ayah.surahNumber}_${ayah.ayahNumber}`;
      animateToMushafPage(ayah.page);
      setSearchHighlightDomId(domId);
      if (searchHighlightTimerRef.current !== null) {
        window.clearTimeout(searchHighlightTimerRef.current);
      }
      searchHighlightTimerRef.current = window.setTimeout(() => {
        setSearchHighlightDomId(null);
      }, 6500);
    },
    [animateToMushafPage]
  );

  // Helper renderers for 1-page & 2-page Mushaf slots
  const renderSingleSlot = (pos: number) => {
    if (pos <= 0) {
      return (
        <MushafPageSurface
          kind="front_cover"
          side="single"
          mushafEdition={mushafEdition}
          mushafTone={mushafTone}
          compactLandscape={compactLandscape}
          tajweedColors={tajweedColors}
          activeUnitDomId={activeUnitDomId}
          searchHighlightDomId={searchHighlightDomId}
          onSelectAyahToPlay={handleSelectAyahOnPage}
          onOpenNavigator={() => {
            setNavTab('surahs');
            setNavOpen(true);
          }}
          onOpenBook={triggerNext}
        />
      );
    }
    if (pos >= maxPosition) {
      return (
        <MushafPageSurface
          kind="back_cover"
          side="single"
          mushafEdition={mushafEdition}
          mushafTone={mushafTone}
          compactLandscape={compactLandscape}
          tajweedColors={tajweedColors}
          activeUnitDomId={activeUnitDomId}
          searchHighlightDomId={searchHighlightDomId}
          onSelectAyahToPlay={handleSelectAyahOnPage}
          onOpenNavigator={() => setNavOpen(true)}
          onRestartBook={() => {
            soundEngine.playPageFlip('prev', true);
            setPosition(1);
          }}
        />
      );
    }
    return (
      <MushafPageSurface
        kind="inner"
        side="single"
        pageModel={mushafIndex?.pages[pos - 1]}
        mushafEdition={mushafEdition}
        mushafTone={mushafTone}
        compactLandscape={compactLandscape}
        zoomScale={mushafZoom}
        tajweedColors={tajweedColors}
        activeUnitDomId={activeUnitDomId}
        searchHighlightDomId={searchHighlightDomId}
        onSelectAyahToPlay={handleSelectAyahOnPage}
        onOpenNavigator={() => {
          setNavTab('surahs');
          setNavOpen(true);
        }}
      />
    );
  };

  const renderSpreadHalf = (spreadIdx: number, half: 'right' | 'left') => {
    if (spreadIdx <= 0) {
      return half === 'left' ? renderSingleSlot(0) : <div className="empty-desk-half" />;
    }
    if (spreadIdx >= maxPosition) {
      return half === 'right' ? renderSingleSlot(maxPosition) : <div className="empty-desk-half" />;
    }
    const pIdx = half === 'right' ? (spreadIdx - 1) * 2 : (spreadIdx - 1) * 2 + 1;
    return (
      <MushafPageSurface
        kind="inner"
        side={half}
        pageModel={mushafIndex?.pages[pIdx]}
        mushafEdition={mushafEdition}
        mushafTone={mushafTone}
        compactLandscape={compactLandscape}
        zoomScale={mushafZoom}
        tajweedColors={tajweedColors}
        activeUnitDomId={activeUnitDomId}
        searchHighlightDomId={searchHighlightDomId}
        onSelectAyahToPlay={handleSelectAyahOnPage}
        onOpenNavigator={() => {
          setNavTab('surahs');
          setNavOpen(true);
        }}
      />
    );
  };

  const currentMushafPageNum =
    position <= 0
      ? 1
      : position >= maxPosition
        ? 604
        : isTwoPage
          ? (position - 1) * 2 + 1
          : position;

  const currentPageObj = mushafIndex?.pages[currentMushafPageNum - 1];

  const statusLabel = useMemo(() => {
    if (position <= 0) return 'المُصْحَفُ الشَّرِيفُ';
    if (position >= maxPosition) return 'خِتَامُ المُصْحَفِ';
    if (isTwoPage) {
      const rP = (position - 1) * 2 + 1;
      const lP = Math.min(604, rP + 1);
      return `ص ${toArabicDigits(rP)}–${toArabicDigits(lP)} • ج ${toArabicDigits(currentPageObj?.juz || 1)}`;
    }
    return `ص ${toArabicDigits(position)} / ٦٠٤`;
  }, [position, maxPosition, isTwoPage, currentPageObj?.juz]);

  if (loadError) {
    return (
      <div className="mushaf-loading-screen" dir="rtl">
        <p>{loadError}</p>
        <button type="button" className="topbar-btn" onClick={onBackToLibrary}>
          العودة للمكتبة
        </button>
      </div>
    );
  }

  if (!mushafIndex) {
    return (
      <div className="mushaf-loading-screen" dir="rtl">
        <Loader2 size={28} className="spin-icon gold-icon" />
        <p>جاري تجهيز المصحف الشريف الكامل (٦٠٤ صفحات بالرسم العثماني)...</p>
      </div>
    );
  }

  const progressPct = maxPosition > 0 ? Math.round((position / maxPosition) * 100) : 0;

  return (
    <>
      {/* Sacred Mushaf Compact Responsive Topbar (Zero Overflow in Portrait!) */}
      <header className="sanctuary-topbar mushaf-topbar">
        <div className="topbar-right">
          <button
            type="button"
            id="btn-mushaf-back-library"
            className="topbar-btn library-home-btn"
            onClick={() => {
              stopAudio();
              onBackToLibrary();
            }}
            title="العودة إلى المكتبة الرئيسية"
          >
            <LayoutGrid size={15} />
            <span className="btn-label-hide-xs">الرَّئِيسِيَّة</span>
          </button>

          <button
            type="button"
            id="btn-open-mushaf-index"
            className="topbar-btn gold-accent-btn"
            onClick={() => {
              setNavTab('surahs');
              setNavOpen(true);
            }}
            title="السور والأجزاء والأحزاب والبحث"
          >
            <List size={15} />
            <span>الفِهْرِس</span>
          </button>
        </div>

        <div className="topbar-center">
          <span className="page-status-pill">{statusLabel}</span>
          <div className="mini-progress-track" aria-hidden="true">
            <div className="mini-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="topbar-left">
          {/* Elderly Comfort Zoom Controls (100% .. 220%) */}
          <div className="mushaf-zoom-pill-group" role="group" aria-label="تكبير وتصغير خط المصحف">
            <button
              type="button"
              id="btn-mushaf-zoom-out"
              className="topbar-icon-btn"
              disabled={mushafZoom <= 1}
              onClick={() => {
                soundEngine.playCounterTap();
                updateMushafZoom(mushafZoom - 0.15);
              }}
              title="تصغير خط المصحف"
              aria-label="تصغير خط المصحف"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              id="btn-mushaf-zoom-reset"
              className={`topbar-btn mushaf-zoom-pct-btn ${mushafZoom > 1.02 ? 'gold-accent-btn' : ''}`}
              onClick={() => {
                soundEngine.playCounterTap();
                updateMushafZoom(mushafZoom > 1.02 ? 1 : 1.5);
              }}
              title="اضغط للتبديل السريع بين ١٠٠٪ و ١٥٠٪"
            >
              <span>{toArabicDigits(Math.round(mushafZoom * 100))}٪</span>
            </button>
            <button
              type="button"
              id="btn-mushaf-zoom-in"
              className="topbar-icon-btn"
              disabled={mushafZoom >= 2.2}
              onClick={() => {
                soundEngine.playCounterTap();
                updateMushafZoom(mushafZoom + 0.15);
              }}
              title="تكبير خط المصحف لكبار السن (حتى ٢٢٠٪)"
              aria-label="تكبير خط المصحف"
            >
              <ZoomIn size={14} />
            </button>
          </div>

          {/* Unified Mushaf Options & Design Menu (Design, Tajweed, Light/Dark, Spread, Search, Offline) */}
          <button
            type="button"
            id="btn-open-mushaf-editions"
            className="topbar-btn gold-accent-btn"
            onClick={() => setEditionModalOpen(true)}
            title="خيارات المصحف: التصميم، التجويد، فاتح/داكن، البحث، التحميل أوفلاين"
          >
            <Palette size={15} />
            <span>خِيَارَات</span>
          </button>
        </div>
      </header>

      {/* Main 3D Mushaf Stage (supports 1-Finger Horizontal Page Swipe, 2-Finger Pinch-to-Zoom & Double-Tap) */}
      <main
        className="sanctuary-book-main"
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchRef.current = {
              active: true,
              startDist: Math.hypot(dx, dy) || 1,
              startZoom: mushafZoom,
            };
          } else if (e.touches.length === 1) {
            (e.currentTarget as HTMLElement).dataset.swipeStartX = String(e.touches[0].clientX);
            (e.currentTarget as HTMLElement).dataset.swipeStartY = String(e.touches[0].clientY);
            (e.currentTarget as HTMLElement).dataset.swipeStartT = String(Date.now());
          }
        }}
        onTouchMove={(e) => {
          if (pinchRef.current.active && e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const curDist = Math.hypot(dx, dy);
            const ratio = curDist / Math.max(20, pinchRef.current.startDist);
            updateMushafZoom(pinchRef.current.startZoom * ratio);
          }
        }}
        onTouchEnd={(e) => {
          if (pinchRef.current.active) {
            if (e.touches.length < 2) pinchRef.current.active = false;
            return;
          }
          const el = e.currentTarget as HTMLElement;
          const sx = Number(el.dataset.swipeStartX || 'NaN');
          const sy = Number(el.dataset.swipeStartY || 'NaN');
          const st = Number(el.dataset.swipeStartT || '0');
          delete el.dataset.swipeStartX;
          delete el.dataset.swipeStartY;
          delete el.dataset.swipeStartT;
          if (!Number.isFinite(sx) || !Number.isFinite(sy) || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - sx;
          const dy = e.changedTouches[0].clientY - sy;
          const dt = Date.now() - st;
          // Crisp horizontal swipe (works even alongside vertical scrolling)
          if (dt < 750 && Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            // RTL Arabic Mushaf: swipe right -> Next page, swipe left -> Previous page
            if (dx > 0) {
              triggerNext();
            } else {
              triggerPrev();
            }
          }
        }}
        onDoubleClick={(e) => {
          const targetEl = e.target as HTMLElement;
          if (targetEl.closest('button, a, input, select')) return;
          if (position > 0 && position < maxPosition) {
            updateMushafZoom(mushafZoom > 1.05 ? 1 : 1.5);
          }
        }}
      >
        {!isTwoPage ? (
          <div
            ref={containerRef}
            className={`book-stage-3d mode-single ${position === 0 || position === maxPosition ? 'is-cover-state' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          >
            <div className="single-book-chassis">
              {position > 0 && position < maxPosition && (
                <>
                  <div className="paper-stack-edge left-stack" aria-hidden="true" />
                  <div className="leather-spine-strip right-spine" aria-hidden="true" />
                </>
              )}

              <div className="single-leaf-viewport">
                {!flipDir && (
                  <div className="leaf-layer base-layer">{renderSingleSlot(position)}</div>
                )}

                {flipDir === 'next' && (
                  <>
                    <div className="leaf-layer under-layer">
                      {renderSingleSlot(position + 1)}
                      <div ref={underShadowARef} className="under-cast-shadow" />
                    </div>
                    <div
                      ref={flippingLeafRef}
                      className="leaf-layer flipping-single-leaf"
                      style={{ transformOrigin: '100% 50%' }}
                    >
                      {renderSingleSlot(position)}
                      <div ref={sheenFrontRef} className="curl-specular-sheen" />
                    </div>
                  </>
                )}

                {flipDir === 'prev' && (
                  <>
                    <div className="leaf-layer under-layer">
                      {renderSingleSlot(position)}
                      <div ref={underShadowARef} className="under-cast-shadow" />
                    </div>
                    <div
                      ref={flippingLeafRef}
                      className="leaf-layer flipping-single-leaf"
                      style={{ transformOrigin: '100% 50%' }}
                    >
                      {renderSingleSlot(position - 1)}
                      <div ref={sheenFrontRef} className="curl-specular-sheen" />
                    </div>
                  </>
                )}
              </div>

              {position > 0 && (
                <>
                  <button
                    type="button"
                    id="btn-mushaf-prev"
                    className="edge-nav-tab edge-right-prev"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={triggerPrev}
                    disabled={position <= 0 || Boolean(flipDir)}
                    aria-label="الصفحة السابقة"
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    id="btn-mushaf-next"
                    className="edge-nav-tab edge-left-next"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={triggerNext}
                    disabled={position >= maxPosition || Boolean(flipDir)}
                    aria-label="الصفحة التالية"
                  >
                    <ChevronLeft size={15} />
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            className={`book-stage-3d mode-spread ${position > 0 && position < maxPosition ? 'is-open-spread' : 'is-cover-state'}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          >
            <div className="spread-book-chassis">
              {position > 0 && position < maxPosition && (
                <>
                  <div className="paper-stack-edge spread-left-stack" aria-hidden="true" />
                  <div className="paper-stack-edge spread-right-stack" aria-hidden="true" />
                </>
              )}

              <div className="spread-leaves-stage">
                {!flipDir && (
                  <>
                    <div className="spread-half left-half">
                      {renderSpreadHalf(position, 'left')}
                    </div>
                    <div className="spread-half right-half">
                      {renderSpreadHalf(position, 'right')}
                    </div>
                  </>
                )}

                {flipDir === 'next' && (
                  <>
                    <div className="spread-half left-half">
                      {renderSpreadHalf(position + 1, 'left')}
                      <div ref={underShadowARef} className="under-cast-shadow" />
                    </div>
                    <div className="spread-half right-half">
                      {renderSpreadHalf(position, 'right')}
                      <div ref={underShadowBRef} className="under-cast-shadow" />
                    </div>
                    <div
                      ref={flippingLeafRef}
                      className="spread-flipping-leaf hinge-center-from-left"
                    >
                      <div className="leaf-face leaf-front">
                        {renderSpreadHalf(position, 'left')}
                        <div ref={sheenFrontRef} className="curl-specular-sheen" />
                      </div>
                      <div className="leaf-face leaf-back-pos">
                        {renderSpreadHalf(position + 1, 'right')}
                        <div ref={sheenBackRef} className="curl-specular-sheen" />
                      </div>
                    </div>
                  </>
                )}

                {flipDir === 'prev' && (
                  <>
                    <div className="spread-half left-half">
                      {renderSpreadHalf(position, 'left')}
                      <div ref={underShadowBRef} className="under-cast-shadow" />
                    </div>
                    <div className="spread-half right-half">
                      {renderSpreadHalf(position - 1, 'right')}
                      <div ref={underShadowARef} className="under-cast-shadow" />
                    </div>
                    <div
                      ref={flippingLeafRef}
                      className="spread-flipping-leaf hinge-center-from-right"
                    >
                      <div className="leaf-face leaf-front">
                        {renderSpreadHalf(position, 'right')}
                        <div ref={sheenFrontRef} className="curl-specular-sheen" />
                      </div>
                      <div className="leaf-face leaf-back-neg">
                        {renderSpreadHalf(position - 1, 'left')}
                        <div ref={sheenBackRef} className="curl-specular-sheen" />
                      </div>
                    </div>
                  </>
                )}

                {position > 0 && position < maxPosition && (
                  <div className="center-gutter-crease" aria-hidden="true" />
                )}
              </div>

              {position > 0 && (
                <>
                  <button
                    type="button"
                    className="edge-nav-tab edge-right-prev"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={triggerPrev}
                    disabled={position <= 0 || Boolean(flipDir)}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="edge-nav-tab edge-left-next"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={triggerNext}
                    disabled={position >= maxPosition || Boolean(flipDir)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Dedicated Mushaf Audio Dock — Exact Royal Design + Ayah/Surah Repeat + 14 Sheikhs */}
      <footer className="sanctuary-audio-footer">
        <div
          className={`reciter-audio-dock mushaf-luxury-dock ${isPlaying ? 'is-dock-playing' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="dock-progress-track" aria-hidden="true">
            <div ref={progressFillRef} className="dock-progress-fill" />
          </div>

          {/* Right: Sheikh Selector Pill */}
          <button
            type="button"
            id="btn-mushaf-reciter-picker"
            className="dock-sheikh-btn"
            onClick={() => setReciterModalOpen(true)}
            title="اختيار قارئ المصحف الشريف وإعدادات التكرار"
          >
            <span className="sheikh-mic-badge">
              <Mic2 size={14} />
            </span>
            <span className="sheikh-meta">
              <span className="sheikh-name">{reciter.shortName}</span>
              <span className="sheikh-now-playing">
                {currentTrackLabel ||
                  `${currentPageObj?.primarySurahName || 'سُورَةُ الفَاتِحَةِ'} • اضغط آية أو استماع ✦`}
              </span>
            </span>
          </button>

          {/* Center: Transport Controls */}
          <div className="dock-transport-group">
            <button
              type="button"
              id="btn-mushaf-audio-prev"
              className="dock-icon-btn"
              onClick={() => {
                if (currentQIdxRef.current > 0) {
                  playQueueAtIndex(currentQIdxRef.current - 1, true, false);
                }
              }}
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <SkipForward size={15} />
            </button>

            <button
              type="button"
              id="btn-mushaf-play-pause"
              className={`dock-play-btn ${isPlaying ? 'playing' : ''}`}
              onClick={handleTogglePlayPause}
              title={isPlaying ? 'إيقاف التلاوة مؤقتاً' : 'تشغيل تلاوة المصحف المتزامنة'}
            >
              {isLoadingAudio ? (
                <Loader2 size={17} className="spin-icon" />
              ) : isPlaying ? (
                <Pause size={17} />
              ) : (
                <Play size={17} />
              )}
              <span className="play-btn-label">{isPlaying ? 'إيقاف' : 'استماع'}</span>
            </button>

            <button
              type="button"
              id="btn-mushaf-audio-next"
              className="dock-icon-btn"
              onClick={() => {
                if (currentQIdxRef.current + 1 < mushafQueueRef.current.length) {
                  playQueueAtIndex(currentQIdxRef.current + 1, true, false);
                }
              }}
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <SkipBack size={15} />
            </button>
          </div>

          {/* Left: Ayah Repeat & Surah Repeat Pills */}
          <div className="dock-left-actions mushaf-repeat-actions">
            <button
              type="button"
              id="btn-mushaf-repeat-ayah"
              className={`dock-mode-btn ${ayahRepeat !== 1 ? 'is-active-mode' : ''}`}
              onClick={() => {
                const idx = AYAH_REPEAT_CYCLE.indexOf(ayahRepeat);
                const next = AYAH_REPEAT_CYCLE[(idx + 1) % AYAH_REPEAT_CYCLE.length];
                setAyahRepeat(next);
                soundEngine.playCounterTap();
              }}
              title="تكرار الآية الواحدة"
            >
              <Repeat1 size={13} />
              <span className="mushaf-rep-txt">آية {formatRepeatBadge(ayahRepeat)}</span>
            </button>

            <button
              type="button"
              id="btn-mushaf-repeat-surah"
              className={`dock-mode-btn ${surahRepeat !== 1 ? 'is-active-mode' : ''}`}
              onClick={() => {
                const idx = SURAH_REPEAT_CYCLE.indexOf(surahRepeat);
                const next = SURAH_REPEAT_CYCLE[(idx + 1) % SURAH_REPEAT_CYCLE.length];
                setSurahRepeat(next);
                soundEngine.playCounterTap();
              }}
              title="تكرار السورة كاملة"
            >
              <Repeat size={13} />
              <span className="mushaf-rep-txt">سورة {formatRepeatBadge(surahRepeat)}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* 14-Sheikh Picker & Repeat Settings Modal (Matches Royal TOC/Reciter Sheet!) */}
      {reciterModalOpen && (
        <div
          className="toc-backdrop"
          onClick={() => setReciterModalOpen(false)}
          onPointerDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="اختيار قارئ المصحف الشريف"
        >
          <div
            className="toc-sheet reciter-sheet"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <header className="toc-header">
              <div className="toc-title-row">
                <div className="toc-heading-group">
                  <Mic2 size={19} className="gold-icon" />
                  <h2>قُرَّاءُ المُصْحَفِ الشَّرِيفِ (١٤ شَيْخاً)</h2>
                </div>
                <button
                  type="button"
                  id="btn-close-mushaf-reciters"
                  className="toc-close-btn"
                  onClick={() => setReciterModalOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="reciter-options-bar">
                <button
                  type="button"
                  className={`reciter-opt-chip ${ayahRepeat !== 1 ? 'active' : ''}`}
                  onClick={() => {
                    const idx = AYAH_REPEAT_CYCLE.indexOf(ayahRepeat);
                    setAyahRepeat(AYAH_REPEAT_CYCLE[(idx + 1) % AYAH_REPEAT_CYCLE.length]);
                    soundEngine.playCounterTap();
                  }}
                >
                  تكرار الآية: {ayahRepeat === -1 ? 'مفتوح ∞' : `${toArabicDigits(ayahRepeat)} مرات`}
                </button>

                <button
                  type="button"
                  className={`reciter-opt-chip ${surahRepeat !== 1 ? 'active' : ''}`}
                  onClick={() => {
                    const idx = SURAH_REPEAT_CYCLE.indexOf(surahRepeat);
                    setSurahRepeat(SURAH_REPEAT_CYCLE[(idx + 1) % SURAH_REPEAT_CYCLE.length]);
                    soundEngine.playCounterTap();
                  }}
                >
                  تكرار السورة: {surahRepeat === -1 ? 'مفتوح ∞' : `${toArabicDigits(surahRepeat)} مرات`}
                </button>
              </div>
            </header>

            <div className="toc-list-body">
              {RECITERS.map((r) => {
                const selected = r.id === reciter.id;
                const rMeta = getReciterOfflineMeta(r.folder);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`toc-item-btn reciter-row ${selected ? 'is-selected-reciter' : ''}`}
                    onClick={() => handleChangeReciter(r.id)}
                  >
                    <span className="toc-item-num">
                      {selected ? <Check size={15} /> : <Mic2 size={14} />}
                    </span>
                    <span className="toc-item-text">
                      <strong>{r.name}</strong>
                      <small>
                        {r.styleLabel}
                        {rMeta.cachedSurahs.length > 0
                          ? ` • محفوظ أوفلاين (${toArabicDigits(rMeta.cachedSurahs.length)} سورة)`
                          : ''}
                      </small>
                    </span>
                    {r.ruqyahFeatured && (
                      <span className="ruqyah-star-pill">
                        <Sparkles size={11} /> مجوّد/مرتل
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Surah / Juz / Hizb / Search Navigator Modal */}
      <MushafNavigatorModal
        open={navOpen}
        initialTab={navTab}
        onClose={() => setNavOpen(false)}
        mushafIndex={mushafIndex}
        cachedSurahsSet={cachedSurahsSet}
        onJumpToMushafPage={(pg) => animateToMushafPage(pg)}
        onJumpToAyah={handleJumpToAyahAndHighlight}
        onJumpAndPlayAyah={(ayah) => {
          handleJumpToAyahAndHighlight(ayah);
          handleSelectAyahOnPage(ayah, false);
        }}
      />

      {/* Unified Mushaf Options & Design Modal (Design, Tajweed, Light/Dark, Zoom, Spread, Search, Offline) */}
      {editionModalOpen && (
        <div
          className="toc-backdrop"
          onClick={() => setEditionModalOpen(false)}
          onPointerDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="خيارات وتصميم المصحف الشريف"
        >
          <div className="toc-sheet reciter-sheet" onClick={(e) => e.stopPropagation()} dir="rtl">
            <header className="toc-header">
              <div className="toc-title-row">
                <div className="toc-heading-group">
                  <Palette size={19} className="gold-icon" />
                  <h2>خِيَارَاتُ وَتَصْمِيمُ المُصْحَفِ الشَّرِيفِ</h2>
                </div>
                <button
                  type="button"
                  id="btn-close-mushaf-editions"
                  className="toc-close-btn"
                  onClick={() => setEditionModalOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Grouped Quick Controls Grid */}
              <div className="reciter-options-bar" style={{ flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  id="btn-toggle-mushaf-tone"
                  className={`reciter-opt-chip ${mushafTone === 'dark' ? 'is-active' : ''}`}
                  onClick={() => {
                    soundEngine.playCounterTap();
                    onToggleMushafTone();
                  }}
                >
                  {mushafTone === 'dark' ? <Moon size={14} /> : <Sun size={14} />}{' '}
                  {mushafTone === 'dark' ? 'الوضع الليلي الداكن ✓' : 'الوضع النهاري الفاتح'}
                </button>

                <button
                  type="button"
                  id="btn-toggle-tajweed"
                  className={`reciter-opt-chip ${tajweedColors ? 'is-active' : ''}`}
                  onClick={() => {
                    const next = !tajweedColors;
                    setTajweedColors(next);
                    localStorage.setItem('mushaf_tajweed_colors_v1', String(next));
                    soundEngine.playCounterTap();
                  }}
                >
                  <Sparkles size={14} />{' '}
                  {tajweedColors ? 'تلوين التجويد: مُفَعَّل ✓' : 'تلوين التجويد: مُعَطَّل'}
                </button>

                <button
                  type="button"
                  id="btn-toggle-mushaf-spread"
                  className="reciter-opt-chip"
                  onClick={() => {
                    soundEngine.playCounterTap();
                    onToggleSpread();
                  }}
                >
                  {isTwoPage ? <FileText size={14} /> : <Columns2 size={14} />}{' '}
                  {isTwoPage ? 'التبديل لصفحة واحدة' : 'التبديل لصفحتين'}
                </button>

                <button
                  type="button"
                  id="btn-open-mushaf-search"
                  className="reciter-opt-chip"
                  onClick={() => {
                    setEditionModalOpen(false);
                    setNavTab('search');
                    setNavOpen(true);
                  }}
                >
                  <Search size={14} /> البحث في القرآن الكريم
                </button>

                <button
                  type="button"
                  id="btn-open-mushaf-offline"
                  className="reciter-opt-chip"
                  onClick={() => {
                    setEditionModalOpen(false);
                    setOfflineModalOpen(true);
                  }}
                >
                  <DownloadCloud size={14} /> تحميل السور أوفلاين
                </button>

                <button
                  type="button"
                  className="reciter-opt-chip"
                  onClick={() => {
                    setEditionModalOpen(false);
                    onOpenAppearance();
                  }}
                >
                  إعدادات حركة التقليب والواجهة ✦
                </button>
              </div>

              {/* Quick Elderly Comfort Zoom Presets */}
              <div className="reciter-options-bar" style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, opacity: 0.85 }}>حجم خط المصحف:</span>
                {[1.0, 1.25, 1.5, 1.8, 2.2].map((z) => (
                  <button
                    key={z}
                    type="button"
                    className={`reciter-opt-chip ${Math.abs(mushafZoom - z) < 0.06 ? 'is-active' : ''}`}
                    onClick={() => {
                      soundEngine.playCounterTap();
                      updateMushafZoom(z);
                    }}
                  >
                    {toArabicDigits(Math.round(z * 100))}٪
                  </button>
                ))}
              </div>
            </header>

            <div className="toc-list-body">
              {MUSHAF_EDITIONS.map((ed) => {
                const selected = ed.id === mushafEdition;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    id={`btn-select-edition-${ed.id}`}
                    className={`toc-item-btn reciter-row ${selected ? 'is-selected-reciter' : ''}`}
                    onClick={() => {
                      setMushafEdition(ed.id);
                      localStorage.setItem('mushaf_edition_style_v1', ed.id);
                      soundEngine.playCounterTap();
                      setEditionModalOpen(false);
                    }}
                  >
                    <span className="toc-item-num">
                      {selected ? <Check size={15} /> : <Sparkles size={14} />}
                    </span>
                    <span className="toc-item-text">
                      <strong>{ed.titleAr}</strong>
                      <small>{ed.descAr}</small>
                    </span>
                    <span className="ruqyah-star-pill">{ed.badgeAr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Offline Quran Audio Download Manager Modal */}
      <MushafOfflineModal
        open={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        reciter={reciter}
        mushafIndex={mushafIndex}
        currentSurahNumber={currentPageObj?.primarySurahNumber || 1}
        currentJuzNumber={currentPageObj?.juz || 1}
        onCacheUpdated={() => setCacheVersion((v) => v + 1)}
      />
    </>
  );
};
