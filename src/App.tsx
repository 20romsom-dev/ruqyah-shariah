import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Columns2,
  FileText,
  Volume2,
  VolumeX,
  List,
  Plus,
  Minus,
  Download,
  Headphones,
  Palette,
  Home,
  Compass,
  Settings,
} from 'lucide-react';
import {
  getLibraryBookById,
  type LibraryBookId,
} from './data/libraryCatalog';
import type { BookThemeId, FlipStyleId } from './data/themes';
import { buildBalancedPages } from './utils/bookPaginator';
import type { BookPageData, MeasuredBlockMetrics } from './utils/bookPaginator';
import { BookMeasurer } from './components/BookMeasurer';
import { InteractiveBook } from './components/InteractiveBook';
import type { InteractiveBookHandle } from './components/InteractiveBook';
import { AudioReciterDock } from './components/AudioReciterDock';
import { TocModal } from './components/TocModal';
import { AppearanceModal, type ReadingLayoutMode } from './components/AppearanceModal';
import { EssenceDirectView } from './components/EssenceDirectView';
import { PreloadSplash } from './components/PreloadSplash';
import { MainDashboardView } from './components/MainDashboardView';
import { GhareebMosuliTabView } from './components/GhareebMosuliTabView';
import { QiblaTabView } from './components/QiblaTabView';
import { HolyQuranMushafView } from './components/HolyQuranMushafView';
import type { MushafSurfaceTone } from './components/MushafPageSurface';
import { TasbihView } from './components/TasbihView';
import { PrayerCalendarView } from './components/PrayerCalendarView';
import { NearbyMosquesView } from './components/NearbyMosquesView';
import { QuranRadioView } from './components/QuranRadioView';
import { RadioMiniPlayerBar } from './components/RadioMiniPlayerBar';
import { KidsTafsirBookView } from './components/KidsTafsirBookView';
import { KidsAcademyView } from './components/KidsAcademyView';
import { KidsProphetsView } from './components/KidsProphetsView';
import { KidsHubFolderView } from './components/KidsHubFolderView';
import { MushafTeacherView } from './components/MushafTeacherView';
import { SheikhsAudioLibraryView } from './components/SheikhsAudioLibraryView';
import {
  WorshipSettingsModal,
  type WorshipSettingsSectionId,
} from './components/WorshipSettingsModal';
import {
  AdhanFullScreenOverlay,
  type ActiveAdhanSession,
} from './components/AdhanFullScreenOverlay';
import { AdhkarVisualCinemaModal } from './components/AdhkarVisualCinemaModal';
import { NufaisCinemaModal } from './components/NufaisCinemaModal';
import type { AdhkarCinemaKind } from './data/adhkarCinemaData';
import type { NufaisCinemaKind } from './data/nufaisCinemaData';
import {
  loadPrayerSettings,
  savePrayerSettings,
  computePrayerTimesForDate,
  OBLIGATORY_PRAYERS,
  PRAYER_LABELS_AR,
  formatTimeInTimezone,
  type PrayerSettings,
  type ObligatoryPrayerId,
} from './utils/prayerEngine';
import {
  getAdhanVoiceById,
  resolveNativeAdhanAssetSpec,
} from './data/adhanVoices';
import {
  loadSalawatSettings,
  saveSalawatSettings,
  computeSalawatSchedule,
  ALAFASY_LICENSE_STATUS,
  type SalawatReminderSettings,
} from './utils/salawatEngine';
import {
  loadAdvancedWorshipSettings,
  saveAdvancedWorshipSettings,
  buildExtraNativeAlarms,
  stopAllAppAudioGlobally,
  type AdvancedWorshipSettings,
} from './utils/advancedWorshipEngine';
import {
  RuqyahWorshipBridge,
  type ScheduledAdhanAlarmPayload,
  type ScheduledSalawatAlarmPayload,
} from './utils/nativeWorshipBridge';
import { useRecitationPlayer } from './hooks/useRecitationPlayer';
import { soundEngine } from './utils/soundEngine';
import { toArabicDigits } from './utils/arabicNumerals';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const COUNTERS_STORAGE_KEY = 'ruqyah_book_counters_v1';
const LISTENING_MODE_KEY = 'ruqyah_listening_enabled_v1';
const THEME_STORAGE_KEY = 'ruqyah_book_theme_v1';
const FLIP_STYLE_STORAGE_KEY = 'ruqyah_book_flip_style_v1';
const MUSHAF_TONE_STORAGE_KEY = 'ruqyah_mushaf_tone_v1';

export type AppScreenPhase =
  | 'preload'
  | 'home'
  | 'ghareeb_tab'
  | 'quran_radio'
  | 'kids_folder'
  | 'kids_tafsir'
  | 'kids_academy'
  | 'kids_prophets'
  | 'mushaf_teacher'
  | 'sheikhs_library'
  | 'qibla'
  | 'mushaf'
  | 'tasbih'
  | 'calendar'
  | 'mosques'
  | 'reader';

export function App() {
  const [appPhase, setAppPhaseRaw] = useState<AppScreenPhase>('preload');
  const phaseHistoryRef = useRef<AppScreenPhase[]>([]);
  const [exitConfirmOpen, setExitConfirmOpen] = useState<boolean>(false);

  const setAppPhase = useCallback((next: AppScreenPhase) => {
    setAppPhaseRaw((prev) => {
      if (next === prev) return prev;
      if (prev !== 'preload') {
        if (next === 'home') {
          phaseHistoryRef.current = [];
        } else {
          const stack = phaseHistoryRef.current;
          if (stack[stack.length - 1] !== prev) {
            stack.push(prev);
            if (stack.length > 25) stack.shift();
          }
        }
      }
      return next;
    });
  }, []);

  const [selectedBookId, setSelectedBookId] = useState<LibraryBookId>('mas-ashiq');

  const [prayerSettings, setPrayerSettings] = useState<PrayerSettings>(() =>
    loadPrayerSettings()
  );
  const [salawatSettings, setSalawatSettings] = useState<SalawatReminderSettings>(() =>
    loadSalawatSettings()
  );
  const [advancedSettings, setAdvancedSettings] = useState<AdvancedWorshipSettings>(() =>
    loadAdvancedWorshipSettings()
  );

  const [worshipModalOpen, setWorshipModalOpen] = useState<boolean>(false);
  const [worshipModalTab, setWorshipModalTab] = useState<WorshipSettingsSectionId>('adhan');

  const [adhkarCinemaOpen, setAdhkarCinemaOpen] = useState<boolean>(false);
  const [adhkarCinemaKind, setAdhkarCinemaKind] = useState<AdhkarCinemaKind>('morning');
  const [adhkarCinemaAutoPlay, setAdhkarCinemaAutoPlay] = useState<boolean>(false);
  const [adhkarCinemaNativePlaying, setAdhkarCinemaNativePlaying] = useState<boolean>(false);
  const [adhkarCinemaStartedAtMs, setAdhkarCinemaStartedAtMs] = useState<number | undefined>(undefined);
  const [nufaisCinemaOpen, setNufaisCinemaOpen] = useState<boolean>(false);
  const [nufaisCinemaKind, setNufaisCinemaKind] = useState<NufaisCinemaKind>('sakinah');
  const [nufaisCinemaAutoPlay, setNufaisCinemaAutoPlay] = useState<boolean>(false);
  const [mushafInitialJumpPage, setMushafInitialJumpPage] = useState<number | null>(null);

  const [activeAdhanSession, setActiveAdhanSession] = useState<ActiveAdhanSession | null>(
    null
  );
  const lastFiredForegroundKeyRef = useRef<string>('');

  const activeBook = useMemo(
    () => getLibraryBookById(selectedBookId),
    [selectedBookId]
  );

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 412,
    h: typeof window !== 'undefined' ? window.innerHeight : 880,
  }));

  const [modeOverride, setModeOverride] = useState<'auto' | 'single' | 'spread'>('auto');
  const [fontScale, setFontScale] = useState<number>(1);
  const [soundOn, setSoundOn] = useState<boolean>(() => soundEngine.enabled);
  const [listeningEnabled, setListeningEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(LISTENING_MODE_KEY);
    return saved !== null ? saved !== 'false' : true;
  });
  const [themeId, setThemeId] = useState<BookThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as BookThemeId | null;
    return saved || 'emerald-cream';
  });
  const [mushafTone, setMushafTone] = useState<MushafSurfaceTone>(() => {
    const saved = localStorage.getItem(MUSHAF_TONE_STORAGE_KEY) as MushafSurfaceTone | null;
    if (saved === 'dark' || saved === 'light') return saved;
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return savedTheme === 'midnight-gold' ? 'dark' : 'light';
  });
  const [flipStyle, setFlipStyle] = useState<FlipStyleId>(() => {
    const saved = localStorage.getItem(FLIP_STYLE_STORAGE_KEY) as FlipStyleId | null;
    return saved || 'flip3d';
  });
  const [readingLayout, setReadingLayout] = useState<ReadingLayoutMode>(() => {
    const saved = localStorage.getItem('ruqyah_reading_layout_v1');
    return saved === 'essence' ? 'essence' : 'book';
  });
  const handleSelectReadingLayout = useCallback((next: ReadingLayoutMode) => {
    setReadingLayout(next);
    try {
      localStorage.setItem('ruqyah_reading_layout_v1', next);
    } catch {
      // ignore
    }
  }, []);
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [appearanceOpen, setAppearanceOpen] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const metricsCacheRef = useRef<Map<string, MeasuredBlockMetrics>>(new Map());
  const [measuredKey, setMeasuredKey] = useState<string>('');
  const [anchorBlockId, setAnchorBlockId] = useState<string | null>(null);
  const [position, setPosition] = useState<number>(0);
  const bookRef = useRef<InteractiveBookHandle | null>(null);

  const [counters, setCounters] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(COUNTERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const countersRef = useRef<Record<string, number>>(counters);
  countersRef.current = counters;

  useEffect(() => {
    try {
      localStorage.setItem(COUNTERS_STORAGE_KEY, JSON.stringify(counters));
    } catch {
      // ignore
    }
  }, [counters]);

  // Sync hardware Volume Up / Volume Down stop setting to Native Android SharedPreferences AND Web keydown listener
  useEffect(() => {
    RuqyahWorshipBridge.setVolumeKeyStopEnabled(advancedSettings.stopAudioOnVolumeKey).catch(
      () => {}
    );
    const onKeyDown = (ev: KeyboardEvent) => {
      if (!advancedSettings.stopAudioOnVolumeKey) return;
      if (ev.key === 'AudioVolumeUp' || ev.key === 'AudioVolumeDown') {
        stopAllAppAudioGlobally();
        RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advancedSettings.stopAudioOnVolumeKey]);

  const handleOpenSurahAlKahf = useCallback(() => {
    // Surah Al-Kahf starts on Page 293 in the standard 604-page Madani Mushaf
    localStorage.setItem('mushaf_last_page_v1', '293');
    setMushafInitialJumpPage(293);
    setAppPhase('mushaf');
  }, []);

  // Check if cold-launched from an Adhan, Iqamah, Al-Kahf, Adhkar, or Salawat notification
  useEffect(() => {
    let cancelled = false;
    const inspectLaunchIntent = async () => {
      try {
        const trig = await RuqyahWorshipBridge.getLaunchTrigger();
        if (cancelled || !trig.launchedFromNotification) return;
        if (trig.triggerType === 'adhan') {
          setAppPhase('home');
          setActiveAdhanSession({
            mode: 'adhan',
            prayerId: trig.prayerId || 'fajr',
            prayerNameAr: trig.prayerNameAr || 'الفَجْر',
            cityNameAr: trig.cityNameAr || prayerSettings.location.nameAr,
            timeFormatted: trig.timeFormatted || '',
            voiceId:
              trig.voiceId ||
              (trig.prayerId === 'fajr'
                ? prayerSettings.selectedFajrVoiceId
                : prayerSettings.selectedAdhanVoiceId),
            nativeAudioAlreadyPlaying: RuqyahWorshipBridge.isNative(),
            startedAtMs: trig.startedAtMs || Date.now(),
          });
        } else if (trig.triggerType === 'iqamah') {
          setAppPhase('home');
          setActiveAdhanSession({
            mode: 'iqamah',
            prayerId: trig.prayerId || 'asr',
            prayerNameAr: trig.prayerNameAr || 'العَصْر',
            cityNameAr: prayerSettings.location.nameAr,
            timeFormatted: trig.timeFormatted || '',
            voiceId: 'alafasy_bundled',
            nativeAudioAlreadyPlaying: RuqyahWorshipBridge.isNative(),
            startedAtMs: trig.startedAtMs || Date.now(),
            iqamahImageUrl: advancedSettings.iqamah.customImageUrl,
            iqamahCustomText: advancedSettings.iqamah.customText,
            iqamahCustomSubtitle: advancedSettings.iqamah.customSubtitle,
          });
        } else if (trig.triggerType === 'kahf') {
          await RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
          await RuqyahWorshipBridge.clearLaunchTrigger();
          handleOpenSurahAlKahf();
        } else if (trig.triggerType === 'adhkar_morning') {
          await RuqyahWorshipBridge.clearLaunchTrigger();
          setAppPhase('home');
          setAdhkarCinemaKind('morning');
          setAdhkarCinemaAutoPlay(true);
          setAdhkarCinemaNativePlaying(RuqyahWorshipBridge.isNative());
          setAdhkarCinemaStartedAtMs(trig.startedAtMs || Date.now());
          setAdhkarCinemaOpen(true);
        } else if (trig.triggerType === 'adhkar_evening') {
          await RuqyahWorshipBridge.clearLaunchTrigger();
          setAppPhase('home');
          setAdhkarCinemaKind('evening');
          setAdhkarCinemaAutoPlay(true);
          setAdhkarCinemaNativePlaying(RuqyahWorshipBridge.isNative());
          setAdhkarCinemaStartedAtMs(trig.startedAtMs || Date.now());
          setAdhkarCinemaOpen(true);
        } else if (trig.triggerType === 'adhkar_sleep') {
          await RuqyahWorshipBridge.clearLaunchTrigger();
          handleSelectBookFromDashboard('adhkar-sleep');
        } else if (trig.triggerType === 'nufais_sakinah') {
          await RuqyahWorshipBridge.clearLaunchTrigger();
          stopAllAppAudioGlobally();
          setAppPhase('home');
          setNufaisCinemaKind('sakinah');
          setNufaisCinemaAutoPlay(true);
          setNufaisCinemaOpen(true);
        } else if (trig.triggerType === 'nufais_ruqyah') {
          await RuqyahWorshipBridge.clearLaunchTrigger();
          stopAllAppAudioGlobally();
          setAppPhase('home');
          setNufaisCinemaKind('ruqyah');
          setNufaisCinemaAutoPlay(true);
          setNufaisCinemaOpen(true);
        } else if (
          trig.triggerType === 'salawat' ||
          trig.triggerType === 'random_dhikr' ||
          trig.triggerType === 'duha'
        ) {
          setAppPhase('home');
          await RuqyahWorshipBridge.clearLaunchTrigger();
        }
      } catch {
        // ignore
      }
    };
    inspectLaunchIntent();

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        inspectLaunchIntent();
      }
    };
    const onNativeLaunch = () => {
      inspectLaunchIntent();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('ruqyah-native-launch-trigger', onNativeLaunch);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('ruqyah-native-launch-trigger', onNativeLaunch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compute upcoming 7-day Adhan & Sunrise timestamps & synchronize native Android AlarmManager schedules
  const { upcomingAdhanPayloads, upcomingSunrises } = useMemo<{
    upcomingAdhanPayloads: ScheduledAdhanAlarmPayload[];
    upcomingSunrises: number[];
  }>(() => {
    const now = new Date();
    const nowMs = now.getTime();
    const list: ScheduledAdhanAlarmPayload[] = [];
    const sunrises: number[] = [];

    for (let dayOff = 0; dayOff < 7; dayOff++) {
      const dayPrayers = computePrayerTimesForDate(prayerSettings, now, dayOff);
      sunrises.push(dayPrayers.sunrise.getTime());

      OBLIGATORY_PRAYERS.forEach((pid, pIdx) => {
        if (!prayerSettings.adhanEnabled[pid]) return;
        const pDate = dayPrayers[pid];
        if (pDate.getTime() <= nowMs + 1500) return;

        const chosenVoiceId =
          pid === 'fajr'
            ? prayerSettings.selectedFajrVoiceId
            : prayerSettings.selectedAdhanVoiceId;
        const voice = getAdhanVoiceById(chosenVoiceId);
        const spec = resolveNativeAdhanAssetSpec(voice);

        list.push({
          id: 1000 + dayOff * 10 + pIdx,
          triggerAtMs: pDate.getTime(),
          prayerId: pid,
          prayerNameAr: PRAYER_LABELS_AR[pid],
          cityNameAr: prayerSettings.location.nameAr,
          timeFormatted: formatTimeInTimezone(pDate, dayPrayers.timeZone),
          voiceId: voice.id,
          audioSourceType: spec.sourceType,
          audioPath: spec.path,
        });
      });
    }
    return { upcomingAdhanPayloads: list, upcomingSunrises: sunrises };
  }, [prayerSettings]);

  const upcomingAdhanTimestampsMs = useMemo(
    () => upcomingAdhanPayloads.map((p) => p.triggerAtMs),
    [upcomingAdhanPayloads]
  );

  // Sync Adhan + Salawat + Iqamah + Duha (real bird chirp) + Friday Al-Kahf + Morning/Evening Adhkar + Random Dhikr Overlay alarms with Native Android
  useEffect(() => {
    const salawatSched = salawatSettings.enabled
      ? computeSalawatSchedule(salawatSettings, upcomingAdhanTimestampsMs, new Date(), 3)
      : { upcomingTriggers: [] };

    const salawatPayloads: ScheduledSalawatAlarmPayload[] = salawatSched.upcomingTriggers
      .slice(0, 48)
      .map((dt, idx) => ({
        id: 2000 + idx,
        triggerAtMs: dt.getTime(),
        audioSourceType: 'asset',
        audioPath: `public${ALAFASY_LICENSE_STATUS.bundledFallbackUrl}`,
      }));

    const extraPayloads = buildExtraNativeAlarms({
      advanced: advancedSettings,
      upcomingAdhans: upcomingAdhanPayloads.map((p) => ({
        triggerAtMs: p.triggerAtMs,
        prayerId: p.prayerId,
        prayerNameAr: p.prayerNameAr,
      })),
      upcomingSunrises,
      now: new Date(),
    });

    RuqyahWorshipBridge.syncSchedules(
      upcomingAdhanPayloads,
      salawatPayloads,
      extraPayloads
    ).catch(() => {});
  }, [upcomingAdhanPayloads, upcomingAdhanTimestampsMs, upcomingSunrises, salawatSettings, advancedSettings]);

  // Foreground real-time watcher for Adhan AND Automatic Iqamah!
  useEffect(() => {
    const checkForegroundPrayer = () => {
      if (document.visibilityState !== 'visible') return;
      const now = new Date();
      const today = computePrayerTimesForDate(prayerSettings, now, 0);
      for (const pid of OBLIGATORY_PRAYERS) {
        if (!prayerSettings.adhanEnabled[pid]) continue;
        const adhanMs = today[pid].getTime();
        const diffAdhanMs = now.getTime() - adhanMs;
        if (diffAdhanMs >= 0 && diffAdhanMs < 4000) {
          const fireKey = `adhan_${pid}_${adhanMs}`;
          if (lastFiredForegroundKeyRef.current !== fireKey) {
            lastFiredForegroundKeyRef.current = fireKey;
            const vId =
              pid === 'fajr'
                ? prayerSettings.selectedFajrVoiceId
                : prayerSettings.selectedAdhanVoiceId;
            setActiveAdhanSession({
              mode: 'adhan',
              prayerId: pid,
              prayerNameAr: PRAYER_LABELS_AR[pid],
              cityNameAr: prayerSettings.location.nameAr,
              timeFormatted: formatTimeInTimezone(today[pid], today.timeZone),
              voiceId: vId,
              nativeAudioAlreadyPlaying: RuqyahWorshipBridge.isNative(),
              startedAtMs: Date.now(),
            });
          }
        }

        if (advancedSettings.iqamah.enabled) {
          const delayMins = advancedSettings.iqamah.delayMinutesByPrayer[pid] ?? 15;
          const iqamahMs = adhanMs + delayMins * 60_000;
          const diffIqamahMs = now.getTime() - iqamahMs;
          if (diffIqamahMs >= 0 && diffIqamahMs < 4000) {
            const iqKey = `iqamah_${pid}_${iqamahMs}`;
            if (lastFiredForegroundKeyRef.current !== iqKey) {
              lastFiredForegroundKeyRef.current = iqKey;
              setActiveAdhanSession({
                mode: 'iqamah',
                prayerId: pid,
                prayerNameAr: PRAYER_LABELS_AR[pid],
                cityNameAr: prayerSettings.location.nameAr,
                timeFormatted: formatTimeInTimezone(new Date(iqamahMs), today.timeZone),
                voiceId: 'alafasy_bundled',
                nativeAudioAlreadyPlaying: RuqyahWorshipBridge.isNative(),
                startedAtMs: Date.now(),
                iqamahImageUrl: advancedSettings.iqamah.customImageUrl,
                iqamahCustomText: advancedSettings.iqamah.customText,
                iqamahCustomSubtitle: advancedSettings.iqamah.customSubtitle,
              });
            }
          }
        }
      }
    };

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        checkForegroundPrayer();
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [prayerSettings, advancedSettings]);

  const handleUpdatePrayerSettings = useCallback((next: PrayerSettings) => {
    setPrayerSettings(next);
    savePrayerSettings(next);
  }, []);

  const handleUpdateSalawatSettings = useCallback((next: SalawatReminderSettings) => {
    setSalawatSettings(next);
    saveSalawatSettings(next);
  }, []);

  const handleUpdateAdvancedSettings = useCallback((next: AdvancedWorshipSettings) => {
    setAdvancedSettings(next);
    saveAdvancedWorshipSettings(next);
  }, []);

  const toggleListeningEnabled = useCallback((nextVal?: boolean) => {
    setListeningEnabled((prev) => {
      const next = nextVal !== undefined ? nextVal : !prev;
      localStorage.setItem(LISTENING_MODE_KEY, String(next));
      return next;
    });
  }, []);

  const handleSelectTheme = useCallback((nextTheme: BookThemeId) => {
    setThemeId(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    // Sync Mushaf Light/Dark tone automatically when global theme switches!
    const nextTone: MushafSurfaceTone = nextTheme === 'midnight-gold' ? 'dark' : 'light';
    setMushafTone(nextTone);
    localStorage.setItem(MUSHAF_TONE_STORAGE_KEY, nextTone);
    soundEngine.playCounterTap();
  }, []);

  const handleToggleMushafTone = useCallback(() => {
    setMushafTone((prev) => {
      const next: MushafSurfaceTone = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(MUSHAF_TONE_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const handleSelectFlipStyle = useCallback((nextStyle: FlipStyleId) => {
    setFlipStyle(nextStyle);
    localStorage.setItem(FLIP_STYLE_STORAGE_KEY, nextStyle);
    soundEngine.playCounterTap();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  useEffect(() => {
    let timer: number | null = null;
    const onResize = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setViewport({ w: window.innerWidth, h: window.innerHeight });
      }, 100);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const openRadioHandler = () => {
      setAppPhase('quran_radio');
    };
    const stopAdhanOnlyHandler = () => {
      setActiveAdhanSession((cur) => (cur ? null : cur));
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('islamnow-open-quran-radio', openRadioHandler);
    window.addEventListener('ruqyah-stop-adhan-only', stopAdhanOnlyHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('islamnow-open-quran-radio', openRadioHandler);
      window.removeEventListener('ruqyah-stop-adhan-only', stopAdhanOnlyHandler);
    };
  }, []);

  // Android Hardware Back Button: step-by-step history navigation + exit confirmation on Home
  useEffect(() => {
    const onAndroidBack = (e: Event) => {
      queueMicrotask(() => {
        if (e.defaultPrevented) return;
        if (exitConfirmOpen) {
          setExitConfirmOpen(false);
          return;
        }
        if (worshipModalOpen) {
          setWorshipModalOpen(false);
          return;
        }
        if (appearanceOpen) {
          setAppearanceOpen(false);
          return;
        }
        if (tocOpen) {
          setTocOpen(false);
          return;
        }
        if (adhkarCinemaOpen) {
          RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
          RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
          setAdhkarCinemaOpen(false);
          return;
        }
        if (activeAdhanSession) {
          RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
          RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
          setActiveAdhanSession(null);
          return;
        }
        if (phaseHistoryRef.current.length > 0) {
          const prevPhase = phaseHistoryRef.current.pop()!;
          setAppPhaseRaw(prevPhase);
          return;
        }
        if (appPhase !== 'home' && appPhase !== 'preload') {
          setAppPhaseRaw('home');
          return;
        }
        if (appPhase === 'home') {
          setExitConfirmOpen(true);
        }
      });
    };
    window.addEventListener('islamnow-android-back', onAndroidBack);
    return () => window.removeEventListener('islamnow-android-back', onAndroidBack);
  }, [
    appPhase,
    exitConfirmOpen,
    worshipModalOpen,
    appearanceOpen,
    tocOpen,
    adhkarCinemaOpen,
    activeAdhanSession,
  ]);

  const autoIsTwoPage = viewport.w >= viewport.h * 1.12 && viewport.w >= 560;
  const isTwoPage = modeOverride === 'auto' ? autoIsTwoPage : modeOverride === 'spread';
  const showBottomNav =
    appPhase === 'home' ||
    appPhase === 'ghareeb_tab' ||
    appPhase === 'quran_radio' ||
    appPhase === 'qibla';

  const layout = useMemo(() => {
    const compactLandscape = viewport.h < 480 && viewport.w > viewport.h;
    const topBarH = compactLandscape ? 34 : 46;
    const showDock = appPhase === 'mushaf' || (appPhase === 'reader' && listeningEnabled);
    const audioDockH = showDock ? (compactLandscape ? 38 : 54) : 6;
    const stageMarginY = compactLandscape ? 4 : 14;
    const availH = Math.max(220, viewport.h - topBarH - audioDockH - stageMarginY);

    let leafW: number;
    let leafH: number;

    if (isTwoPage) {
      if (appPhase === 'mushaf') {
        // Full-width 2-page Mushaf spread in Landscape & Tablet
        const maxSpreadW = Math.min(viewport.w - 10, 1460);
        leafW = Math.max(250, Math.floor(maxSpreadW / 2));
        leafH = availH;
      } else {
        const maxSpreadW = Math.min(viewport.w - 28, 1240);
        const leafAspect = compactLandscape ? 1.18 : 0.75;
        const idealLeafW = Math.floor(availH * leafAspect);
        leafW = Math.max(260, Math.min(Math.floor(maxSpreadW / 2), idealLeafW));
        leafH = availH;
      }
    } else {
      if (appPhase === 'mushaf') {
        // Full wide 1-page Mushaf in both Portrait and Landscape
        leafH = Math.min(availH, 920);
        leafW = Math.max(290, Math.min(viewport.w - (compactLandscape ? 16 : 8), 960));
      } else {
        const maxSingleW = Math.min(viewport.w - 18, compactLandscape ? 780 : 560);
        leafH = Math.min(availH, 860);
        leafW = compactLandscape
          ? maxSingleW
          : Math.max(260, Math.min(maxSingleW, Math.floor(leafH * 0.76)));
      }
    }

    const padX =
      appPhase === 'mushaf'
        ? compactLandscape
          ? 7
          : 10
        : compactLandscape
          ? 14
          : leafW < 340
            ? 15
            : 22;
    const padY = compactLandscape ? 3 : 9;
    const runningHeaderH = compactLandscape ? 21 : 31;
    const runningFooterH = compactLandscape ? 19 : 28;

    const baseAutoScale = compactLandscape ? 0.82 : leafW < 340 ? 0.9 : 1.0;
    const effectiveFontScale = Number((baseAutoScale * fontScale).toFixed(3));

    const innerW = Math.max(180, leafW - padX * 2 - 4);
    const innerH = Math.max(150, leafH - runningHeaderH - runningFooterH - padY * 2);

    return {
      compactLandscape,
      leafW,
      leafH,
      padX,
      padY,
      runningHeaderH,
      runningFooterH,
      innerW,
      innerH,
      effectiveFontScale,
    };
  }, [viewport.w, viewport.h, isTwoPage, fontScale, listeningEnabled, appPhase]);

  const currentMeasureKey = `${activeBook.id}_${layout.innerW}_${layout.effectiveFontScale}`;
  const cachedMetrics = metricsCacheRef.current.get(currentMeasureKey) || null;

  const handleMeasured = useCallback(
    (m: MeasuredBlockMetrics) => {
      metricsCacheRef.current.set(currentMeasureKey, m);
      setMeasuredKey(currentMeasureKey);
    },
    [currentMeasureKey]
  );

  const pages: BookPageData[] = useMemo(() => {
    const activeMetrics: MeasuredBlockMetrics = cachedMetrics || {
      surahs: {},
      duaChromeHeight: {},
      proseChromeHeight: {},
      atomicHeights: {},
    };
    return buildBalancedPages(activeBook.blocks, activeMetrics, layout.innerH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBook, cachedMetrics, measuredKey, layout.innerH]);

  const maxPosition = isTwoPage ? Math.ceil(pages.length / 2) + 1 : pages.length + 1;

  useEffect(() => {
    if (position === 0) return;
    if (position > maxPosition) {
      setPosition(maxPosition);
      return;
    }
    if (anchorBlockId) {
      const foundPage = pages.find((p) =>
        p.slices.some((s) => s.sourceBlockId === anchorBlockId)
      );
      if (foundPage) {
        const targetPos = isTwoPage
          ? Math.ceil(foundPage.pageNumber / 2)
          : foundPage.pageNumber;
        if (targetPos !== position) {
          setPosition(targetPos);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTwoPage, pages]);

  const handlePositionChange = useCallback(
    (newPos: number) => {
      const clamped = Math.max(0, Math.min(maxPosition, newPos));
      setPosition(clamped);

      if (clamped === 0 || clamped === maxPosition) {
        setAnchorBlockId(null);
      } else {
        const pageIdx = isTwoPage ? (clamped - 1) * 2 : clamped - 1;
        const firstSlice = pages[pageIdx]?.slices[0];
        if (firstSlice) {
          setAnchorBlockId(firstSlice.sourceBlockId);
        }
      }
    },
    [maxPosition, isTwoPage, pages]
  );

  const visiblePageNumbers = useMemo(() => {
    if (position <= 0 || position >= maxPosition) return [];
    if (isTwoPage) {
      const rPage = (position - 1) * 2 + 1;
      return [rPage, rPage + 1];
    }
    return [position];
  }, [position, maxPosition, isTwoPage]);

  const handleDecrementCounter = useCallback((id: string, target: number) => {
    setCounters((prev) => {
      const cur = prev[id] !== undefined ? prev[id] : target;
      return { ...prev, [id]: Math.max(0, cur - 1) };
    });
  }, []);

  const handleResetCounter = useCallback((id: string, target: number) => {
    setCounters((prev) => ({ ...prev, [id]: target }));
  }, []);

  const handleResetAllCounters = useCallback(() => {
    soundEngine.playCounterTap();
    setCounters((prev) => {
      const next = { ...prev };
      for (const b of activeBook.blocks) {
        if ('counter' in b && b.counter) {
          delete next[b.counter.id];
        }
      }
      return next;
    });
  }, [activeBook]);

  const positionLatestRef = useRef(position);
  positionLatestRef.current = position;

  const ensurePageVisibleForAudio = useCallback(
    (pageNumber1Based: number) => {
      const targetPos = isTwoPage
        ? Math.ceil(pageNumber1Based / 2)
        : pageNumber1Based;
      if (targetPos !== positionLatestRef.current) {
        if (bookRef.current) {
          bookRef.current.animateToPosition(targetPos);
        } else {
          handlePositionChange(targetPos);
        }
      }
    },
    [isTwoPage, handlePositionChange]
  );

  const player = useRecitationPlayer({
    listeningEnabled:
      listeningEnabled && appPhase === 'reader' && !activeAdhanSession && !adhkarCinemaOpen,
    pages,
    visiblePageNumbers,
    countersRef,
    onDecrementCounter: handleDecrementCounter,
    onEnsurePageVisible: ensurePageVisibleForAudio,
  });

  const resetAdhkarCountersIfApplicable = useCallback(
    (bookIdToCheck: LibraryBookId) => {
      if (
        bookIdToCheck === 'adhkar-morning' ||
        bookIdToCheck === 'adhkar-evening' ||
        bookIdToCheck === 'adhkar-prayer' ||
        bookIdToCheck === 'adhkar-sleep'
      ) {
        const book = getLibraryBookById(bookIdToCheck);
        setCounters((prev) => {
          const next = { ...prev };
          for (const b of book.blocks) {
            if ('counter' in b && b.counter) {
              delete next[b.counter.id];
            }
          }
          return next;
        });
      }
    },
    []
  );

  const handleSelectBookFromDashboard = useCallback(
    (bookId: LibraryBookId) => {
      player.stopPlayback();
      resetAdhkarCountersIfApplicable(selectedBookId);
      if (bookId === 'ghareeb-mosuli') {
        setAppPhase('ghareeb_tab');
        return;
      }
      setSelectedBookId(bookId);
      setAnchorBlockId(null);
      setPosition(0);
      setAppPhase('reader');
    },
    [player, resetAdhkarCountersIfApplicable, selectedBookId]
  );

  const handleOpenGhareebFlipBook = useCallback(() => {
    player.stopPlayback();
    resetAdhkarCountersIfApplicable(selectedBookId);
    setSelectedBookId('ghareeb-mosuli');
    setAnchorBlockId(null);
    setPosition(0);
    setAppPhase('reader');
  }, [player, resetAdhkarCountersIfApplicable, selectedBookId]);

  const handleReturnToHomeDashboard = useCallback(() => {
    player.stopPlayback();
    resetAdhkarCountersIfApplicable(selectedBookId);
    soundEngine.playCounterTap();
    setTocOpen(false);
    setAppPhase('home');
  }, [player, resetAdhkarCountersIfApplicable, selectedBookId]);

  const handleJumpToPage = useCallback(
    (pageNumber1Based: number) => {
      const targetPos = isTwoPage
        ? Math.ceil(pageNumber1Based / 2)
        : pageNumber1Based;
      if (bookRef.current) {
        bookRef.current.animateToPosition(targetPos);
      } else {
        handlePositionChange(targetPos);
      }
    },
    [isTwoPage, handlePositionChange]
  );

  const toggleSpreadMode = useCallback(() => {
    setModeOverride((prev) => {
      if (prev === 'auto') return isTwoPage ? 'single' : 'spread';
      if (prev === 'single') return 'spread';
      return 'single';
    });
  }, [isTwoPage]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playCounterTap();
  };

  const triggerLiveAdhanNow = useCallback(
    (voiceId: string, pid: string, forcedOutsideTime = true) => {
      stopAllAppAudioGlobally();
      setWorshipModalOpen(false);
      const pName =
        PRAYER_LABELS_AR[(pid as ObligatoryPrayerId) || 'dhuhr'] || 'الظُّهْر';
      const today = computePrayerTimesForDate(prayerSettings, new Date(), 0);
      const pDate = today[(pid as ObligatoryPrayerId) || 'dhuhr'] || new Date();
      setActiveAdhanSession({
        mode: 'adhan',
        prayerId: pid,
        prayerNameAr: pName,
        cityNameAr: prayerSettings.location.nameAr,
        timeFormatted: formatTimeInTimezone(pDate, today.timeZone),
        voiceId,
        nativeAudioAlreadyPlaying: false,
        startedAtMs: Date.now(),
        isForcedOutsideTime: forcedOutsideTime,
      });
    },
    [prayerSettings]
  );

  const triggerLiveIqamahNow = useCallback(() => {
    stopAllAppAudioGlobally();
    setWorshipModalOpen(false);
    setActiveAdhanSession({
      mode: 'iqamah',
      prayerId: 'asr',
      prayerNameAr: 'العَصْر',
      cityNameAr: prayerSettings.location.nameAr,
      timeFormatted: '',
      voiceId: 'alafasy_bundled',
      nativeAudioAlreadyPlaying: false,
      startedAtMs: Date.now(),
      iqamahImageUrl: advancedSettings.iqamah.customImageUrl,
      iqamahCustomText: advancedSettings.iqamah.customText,
      iqamahCustomSubtitle: advancedSettings.iqamah.customSubtitle,
    });
  }, [prayerSettings.location.nameAr, advancedSettings.iqamah]);

  const statusLabel = useMemo(() => {
    if (position === 0) return activeBook.cardTitle;
    if (position >= maxPosition) return 'الغِلَافُ الخَلْفِيُّ';
    if (isTwoPage) {
      const rPage = (position - 1) * 2 + 1;
      const lPage = rPage + 1;
      return `ص ${toArabicDigits(rPage)} – ${toArabicDigits(lPage)} مِنْ ${toArabicDigits(pages.length)}`;
    }
    return `صَفْحَة ${toArabicDigits(position)} مِنْ ${toArabicDigits(pages.length)}`;
  }, [position, maxPosition, isTwoPage, pages.length, activeBook.cardTitle]);

  const progressPct = maxPosition > 0 ? Math.round((position / maxPosition) * 100) : 0;

  return (
    <div
      className={`app-sanctuary-shell ${layout.compactLandscape ? 'is-compact-landscape' : ''} ${
        showBottomNav ? 'has-bottom-nav' : ''
      }`}
      data-theme={themeId}
      style={
        {
          '--leaf-w': `${layout.leafW}px`,
          '--leaf-h': `${layout.leafH}px`,
          '--page-pad-x': `${layout.padX}px`,
          '--page-pad-y': `${layout.padY}px`,
          '--running-header-h': `${layout.runningHeaderH}px`,
          '--running-footer-h': `${layout.runningFooterH}px`,
          '--book-font-scale': layout.effectiveFontScale,
        } as React.CSSProperties
      }
    >
      {/* 1. Cold-Launch 6-Second Animated Preload */}
      {appPhase === 'preload' && (
        <PreloadSplash
          soundEnabled={soundOn}
          onComplete={() => setAppPhase('home')}
        />
      )}

      {/* 2A. Main Dashboard Tab («الرئيسية») */}
      {appPhase === 'home' && (
        <MainDashboardView
          prayerSettings={prayerSettings}
          salawatSettings={salawatSettings}
          advancedSettings={advancedSettings}
          onOpenWorshipSettings={(tab = 'adhan') => {
            setWorshipModalTab(tab);
            setWorshipModalOpen(true);
          }}
          onForceTriggerAdhanNow={() =>
            triggerLiveAdhanNow(prayerSettings.selectedAdhanVoiceId, 'dhuhr', true)
          }
          onOpenAdhkarCinema={(kind) => {
            stopAllAppAudioGlobally();
            setAdhkarCinemaKind(kind);
            setAdhkarCinemaOpen(true);
          }}
          onOpenNufaisCinema={(kind) => {
            stopAllAppAudioGlobally();
            setNufaisCinemaKind(kind);
            setNufaisCinemaAutoPlay(true);
            setNufaisCinemaOpen(true);
          }}
          onOpenSurahAlKahf={handleOpenSurahAlKahf}
          onOpenQiblaTab={() => setAppPhase('qibla')}
          onOpenGhareebTab={() => setAppPhase('ghareeb_tab')}
          onOpenHolyQuran={() => {
            player.stopPlayback();
            setAppPhase('mushaf');
          }}
          onOpenTasbih={() => setAppPhase('tasbih')}
          onOpenPrayerCalendar={() => setAppPhase('calendar')}
          onOpenNearbyMosques={() => setAppPhase('mosques')}
          onOpenQuranRadio={() => setAppPhase('quran_radio')}
          onOpenKidsFolder={() => setAppPhase('kids_folder')}
          onOpenMushafTeacher={() => setAppPhase('mushaf_teacher')}
          onOpenSheikhsLibrary={() => setAppPhase('sheikhs_library')}
          onSelectBook={handleSelectBookFromDashboard}
          onOpenAppearance={() => setAppearanceOpen(true)}
          listeningEnabled={listeningEnabled}
          onToggleListening={() => toggleListeningEnabled()}
        />
      )}

      {/* 2B. Dedicated «الغريب الموصلي» Synchronized Verbatim Tab */}
      {appPhase === 'ghareeb_tab' && (
        <GhareebMosuliTabView onOpenAsFlipBook={handleOpenGhareebFlipBook} />
      )}

      {/* 2B-2. Live Holy Quran Radio Tab («إذاعة القرآن الكريم») */}
      {appPhase === 'quran_radio' && (
        <QuranRadioView onBack={() => setAppPhase('home')} />
      )}

      {/* 2B-3. Unified Kids Islamic World Folder («عالم الطفل المسلم») */}
      {appPhase === 'kids_folder' && (
        <KidsHubFolderView
          onBackHome={() => setAppPhase('home')}
          onOpenKidsTafsir={() => setAppPhase('kids_tafsir')}
          onOpenKidsAcademy={() => setAppPhase('kids_academy')}
          onOpenKidsProphets={() => setAppPhase('kids_prophets')}
          onOpenNufaisSakinah={() => {
            stopAllAppAudioGlobally();
            setNufaisCinemaKind('sakinah');
            setNufaisCinemaAutoPlay(true);
            setNufaisCinemaOpen(true);
          }}
        />
      )}

      {/* 2B-3a. Islamic Kids Channel — Interactive Video Tafsir Book */}
      {appPhase === 'kids_tafsir' && (
        <KidsTafsirBookView onBack={() => setAppPhase('kids_folder')} />
      )}

      {/* 2B-3b. Kids Islamic Academy — 30 YouTube Videos for Wudu, Prayer & Manners */}
      {appPhase === 'kids_academy' && (
        <KidsAcademyView onBack={() => setAppPhase('kids_folder')} />
      )}

      {/* 2B-3c. Kids Prophets Stories — 16 YouTube Videos with List & Next/Prev */}
      {appPhase === 'kids_prophets' && (
        <KidsProphetsView onBackToFolder={() => setAppPhase('kids_folder')} />
      )}

      {/* 2B-5. Al-Mushaf Al-Muallim — Sheikh Mahmoud Khalil Al-Husary Memorization Teacher */}
      {appPhase === 'mushaf_teacher' && (
        <MushafTeacherView onBack={() => setAppPhase('home')} />
      )}

      {/* 2B-6. Sheikhs Audio Folders Library — 14 Reciters, 114 Surahs Online & Offline */}
      {appPhase === 'sheikhs_library' && (
        <SheikhsAudioLibraryView onBackHome={() => setAppPhase('home')} />
      )}

      {/* 2C. Dedicated «القبلة» Compass & True-North Bearing Tab */}
      {appPhase === 'qibla' && (
        <QiblaTabView
          prayerSettings={prayerSettings}
          onOpenLocationSettings={() => {
            setWorshipModalTab('location');
            setWorshipModalOpen(true);
          }}
        />
      )}

      {/* 2D. Complete 604-Page Sacred Holy Quran Mushaf Reader */}
      {appPhase === 'mushaf' && (
        <HolyQuranMushafView
          isTwoPage={isTwoPage}
          compactLandscape={layout.compactLandscape}
          mushafTone={mushafTone}
          onToggleMushafTone={handleToggleMushafTone}
          onToggleSpread={toggleSpreadMode}
          initialJumpPage={mushafInitialJumpPage}
          onConsumedInitialJumpPage={() => setMushafInitialJumpPage(null)}
          flipStyle={flipStyle}
          onBackToLibrary={handleReturnToHomeDashboard}
          onOpenAppearance={() => setAppearanceOpen(true)}
        />
      )}

      {/* 2E. Digital Tasbih */}
      {appPhase === 'tasbih' && (
        <TasbihView onBackHome={() => setAppPhase('home')} />
      )}

      {/* 2F. Live Graphical Monthly Prayer Times Calendar */}
      {appPhase === 'calendar' && (
        <PrayerCalendarView
          prayerSettings={prayerSettings}
          onBackHome={() => setAppPhase('home')}
        />
      )}

      {/* 2G. Nearby Mosques Finder */}
      {appPhase === 'mosques' && (
        <NearbyMosquesView
          prayerSettings={prayerSettings}
          onBackHome={() => setAppPhase('home')}
          onRefreshGpsLocation={async () => {
            try {
              if (RuqyahWorshipBridge.isNative()) {
                const pos = await RuqyahWorshipBridge.getDeviceLocation();
                handleUpdatePrayerSettings({
                  ...prayerSettings,
                  location: {
                    ...prayerSettings.location,
                    lat: pos.lat,
                    lng: pos.lng,
                    nameAr: 'موقعي الحالي (GPS)',
                  },
                });
              } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
                await new Promise<void>((resolve) => {
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      handleUpdatePrayerSettings({
                        ...prayerSettings,
                        location: {
                          ...prayerSettings.location,
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                          nameAr: 'موقعي الحالي (GPS)',
                        },
                      });
                      resolve();
                    },
                    () => resolve(),
                    { timeout: 6000 }
                  );
                });
              }
            } catch {
              // keep last valid location
            }
          }}
        />
      )}

      {/* 3. Interactive 3D Book Reader Stage */}
      {appPhase === 'reader' && (
        <>
          {!cachedMetrics && (
            <BookMeasurer
              key={currentMeasureKey}
              blocks={activeBook.blocks}
              innerWidth={layout.innerW}
              fontScale={layout.effectiveFontScale}
              onMeasured={handleMeasured}
            />
          )}

          <header className="sanctuary-topbar">
            <div className="topbar-right">
              <button
                type="button"
                id="btn-back-home"
                className="topbar-btn library-home-btn"
                onClick={handleReturnToHomeDashboard}
                title="العودة إلى لوحة التحكم الرئيسية"
              >
                <Home size={15} />
                <span className="btn-label-hide-xs">الرَّئِيسِيَّة</span>
              </button>

              <button
                type="button"
                id="btn-open-toc"
                className="topbar-btn gold-accent-btn"
                onClick={() => setTocOpen(true)}
                title="فهرس الأبواب والسور والأدعية"
              >
                <List size={16} />
                <span className="btn-label-hide-xs">الفِهْرِس</span>
              </button>

              <button
                type="button"
                id="btn-toggle-listening-mode"
                className={`topbar-btn listening-master-toggle ${
                  listeningEnabled ? 'is-enabled' : 'is-disabled'
                }`}
                onClick={() => toggleListeningEnabled()}
                title="تشغيل أو إيقاف النطق الصوتي المتقدم (TTS) والتلاوة المتزامنة"
              >
                <Headphones size={15} />
                <span className="listening-label-full">
                  {listeningEnabled ? 'نُطْق TTS: مُفَعَّل' : 'نُطْق TTS: مُعَطَّل'}
                </span>
                <span className="listening-label-short">
                  {listeningEnabled ? 'TTS مُفَعَّل' : 'صَامِت'}
                </span>
              </button>

              {position > 0 && (
                <button
                  type="button"
                  id="btn-go-cover"
                  className="topbar-btn desktop-only-control"
                  onClick={() => {
                    soundEngine.playPageFlip('prev', true);
                    handlePositionChange(0);
                  }}
                >
                  <BookOpen size={15} />
                  <span>الغِلَاف</span>
                </button>
              )}
            </div>

            <div className="topbar-center">
              <span className="page-status-pill">{statusLabel}</span>
              <div className="mini-progress-track" aria-hidden="true">
                <div className="mini-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="topbar-left">
              <button
                type="button"
                id="btn-toggle-reading-layout"
                className={`topbar-btn ${readingLayout === 'essence' ? 'gold-accent-btn' : ''}`}
                onClick={() =>
                  handleSelectReadingLayout(readingLayout === 'essence' ? 'book' : 'essence')
                }
                title="التبديل بين وضع الجوهر المباشر (بدون صور ومقدمات) ونظام الكتاب"
              >
                <BookOpen size={15} />
                <span>{readingLayout === 'essence' ? 'الجَوْهَرُ المُبَاشِرُ ✓' : 'الجَوْهَرُ'}</span>
              </button>

              <button
                type="button"
                id="btn-open-appearance"
                className="topbar-btn appearance-trigger-btn"
                onClick={() => setAppearanceOpen(true)}
                aria-label="التصميمات والمظهر"
              >
                <Palette size={15} />
                <span className="btn-label-hide-xs">التَّصْمِيمَات</span>
              </button>

              <div className="font-scale-group desktop-only-control">
                <button
                  type="button"
                  id="btn-font-dec"
                  className="topbar-icon-btn"
                  onClick={() => setFontScale((s) => Math.max(0.84, Number((s - 0.08).toFixed(2))))}
                  aria-label="تصغير الخط"
                >
                  <Minus size={14} />
                </button>
                <button
                  type="button"
                  id="btn-font-inc"
                  className="topbar-icon-btn"
                  onClick={() => setFontScale((s) => Math.min(1.22, Number((s + 0.08).toFixed(2))))}
                  aria-label="تكبير الخط"
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                id="btn-toggle-spread"
                className="topbar-icon-btn"
                onClick={toggleSpreadMode}
                aria-label="تبديل وضع الصفحة الواحدة والصفحتين"
              >
                {isTwoPage ? <FileText size={15} /> : <Columns2 size={15} />}
              </button>

              <button
                type="button"
                id="btn-toggle-sound"
                className="topbar-icon-btn desktop-only-control"
                onClick={toggleSound}
                aria-label="تبديل صوت التقليب"
              >
                {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>

              {installPrompt ? (
                <button
                  type="button"
                  id="btn-pwa-install"
                  className="topbar-btn install-pill-btn desktop-only-control"
                  onClick={async () => {
                    await installPrompt.prompt();
                    setInstallPrompt(null);
                  }}
                >
                  <Download size={14} />
                  <span>تَثْبِيت</span>
                </button>
              ) : (
                <a
                  href="/downloads/Ruqyah-Shariah-v10.apk"
                  download="Ruqyah-Shariah-v10.apk"
                  id="btn-apk-topbar"
                  className="topbar-btn install-pill-btn desktop-only-control"
                >
                  <Download size={14} />
                  <span>APK</span>
                </a>
              )}
            </div>
          </header>

          <main className={`sanctuary-book-main ${readingLayout === 'essence' ? 'is-essence-mode' : ''}`}>
            {readingLayout === 'essence' ? (
              <EssenceDirectView
                bookMeta={activeBook}
                fontScale={fontScale}
                counters={counters}
                listeningEnabled={listeningEnabled}
                onClickPlayBlock={player.playFromBlockId}
                onDecrementCounter={handleDecrementCounter}
                onResetCounter={handleResetCounter}
                onSwitchToBookMode={() => handleSelectReadingLayout('book')}
              />
            ) : (
              <InteractiveBook
                ref={bookRef}
                bookMeta={activeBook}
                isTwoPage={isTwoPage}
                flipStyle={flipStyle}
                pages={pages}
                position={position}
                maxPosition={maxPosition}
                onChangePosition={handlePositionChange}
                counters={counters}
                listeningEnabled={listeningEnabled}
                activeUnitDomId={player.activeUnitDomId}
                onClickPlayUnit={player.playFromUnitDomId}
                onDecrementCounter={handleDecrementCounter}
                onResetCounter={handleResetCounter}
                onOpenToc={() => setTocOpen(true)}
                apkAvailable={true}
              />
            )}
          </main>

          {listeningEnabled && (
            <footer className="sanctuary-audio-footer">
              <AudioReciterDock
                reciter={player.reciter}
                onChangeReciter={player.changeReciter}
                ttsMode={player.ttsMode}
                onChangeTtsMode={player.setTtsMode}
                playbackRate={player.playbackRate}
                onChangePlaybackRate={player.setPlaybackRate}
                onCyclePlaybackRate={player.cyclePlaybackRate}
                isPlaying={player.isPlaying}
                isLoadingAudio={player.isLoadingAudio}
                currentItem={player.currentItem}
                repeatByCounter={player.repeatByCounter}
                onToggleRepeatByCounter={() => player.setRepeatByCounter((v) => !v)}
                includeDuas={player.includeDuas}
                onToggleIncludeDuas={() => player.setIncludeDuas((v) => !v)}
                onDisableListening={() => toggleListeningEnabled(false)}
                progressFillRef={player.progressFillRef}
                onTogglePlay={player.togglePlayPause}
                onSkipNext={player.skipNextItem}
                onSkipPrev={player.skipPrevItem}
              />
            </footer>
          )}

          <TocModal
            open={tocOpen}
            onClose={() => setTocOpen(false)}
            bookMeta={activeBook}
            pages={pages}
            onJumpToPage={handleJumpToPage}
            onResetAllCounters={handleResetAllCounters}
          />
        </>
      )}

      {/* 3B. Persistent Floating Spotify-Style Radio Mini-Player across all screens while live */}
      {appPhase !== 'preload' && appPhase !== 'home' && appPhase !== 'quran_radio' && (
        <RadioMiniPlayerBar
          variant="floating"
          onOpenFullRadio={() => setAppPhase('quran_radio')}
        />
      )}

      {/* 4. Persistent Main Navigation Bar */}
      {showBottomNav && (
        <nav
          className="sanctuary-bottom-tabbar"
          id="main-bottom-navigation"
          dir="rtl"
          aria-label="شريط التنقل الرئيسي"
        >
          <button
            type="button"
            id="nav-tab-home"
            className={`bottom-nav-item ${appPhase === 'home' ? 'is-active' : ''}`}
            onClick={() => setAppPhase('home')}
          >
            <Home size={18} />
            <span>الرَّئِيسِيَّة</span>
          </button>

          <button
            type="button"
            id="nav-tab-quran-radio"
            className={`bottom-nav-item bottom-nav-radio-featured ${appPhase === 'quran_radio' ? 'is-active' : ''}`}
            onClick={() => setAppPhase('quran_radio')}
          >
            <img
              src="/art/icon-quran-radio.webp"
              alt="إذاعة القرآن الكريم"
              className="bottom-nav-ai-icon"
            />
            <span>إِذَاعَةُ القُرْآن</span>
          </button>

          <button
            type="button"
            id="nav-tab-qibla"
            className={`bottom-nav-item ${appPhase === 'qibla' ? 'is-active' : ''}`}
            onClick={() => setAppPhase('qibla')}
          >
            <Compass size={18} />
            <span>القِبْلَة</span>
          </button>

          <button
            type="button"
            id="nav-tab-quran"
            className="bottom-nav-item"
            onClick={() => setAppPhase('mushaf')}
          >
            <BookOpen size={18} />
            <span>المُصْحَف</span>
          </button>

          <button
            type="button"
            id="nav-tab-adhan-settings"
            className={`bottom-nav-item ${worshipModalOpen ? 'is-active' : ''}`}
            onClick={() => {
              setWorshipModalTab('auto_overlays');
              setWorshipModalOpen(true);
            }}
          >
            <Settings size={18} />
            <span>الإِعْدَادَات</span>
          </button>
        </nav>
      )}

      {/* 5. Worship & Advanced Settings Modal */}
      <WorshipSettingsModal
        isOpen={worshipModalOpen}
        initialSection={worshipModalTab}
        onClose={() => setWorshipModalOpen(false)}
        prayerSettings={prayerSettings}
        onUpdatePrayerSettings={handleUpdatePrayerSettings}
        salawatSettings={salawatSettings}
        onUpdateSalawatSettings={handleUpdateSalawatSettings}
        advancedSettings={advancedSettings}
        onUpdateAdvancedSettings={handleUpdateAdvancedSettings}
        upcomingAdhanTimestampsMs={upcomingAdhanTimestampsMs}
        onTriggerLiveAdhanScreen={triggerLiveAdhanNow}
        onTriggerLiveIqamahScreen={triggerLiveIqamahNow}
        onOpenSurahAlKahf={handleOpenSurahAlKahf}
        onOpenAdhkarCinema={(kind) => {
          stopAllAppAudioGlobally();
          setAdhkarCinemaKind(kind);
          setAdhkarCinemaOpen(true);
        }}
        onOpenNufaisCinema={(kind) => {
          stopAllAppAudioGlobally();
          setNufaisCinemaKind(kind);
          setNufaisCinemaAutoPlay(true);
          setNufaisCinemaOpen(true);
        }}
        onOpenSleepAdhkar={() => {
          handleSelectBookFromDashboard('adhkar-sleep');
        }}
      />

      {/* 6. Full-Screen Adhan & Iqamah Alert Overlay */}
      {activeAdhanSession && (
        <AdhanFullScreenOverlay
          session={activeAdhanSession}
          onDismiss={() => setActiveAdhanSession(null)}
        />
      )}

      {/* 7. Full-Screen Synchronized Morning & Evening Adhkar Video Cinema */}
      <AdhkarVisualCinemaModal
        isOpen={adhkarCinemaOpen}
        initialKind={adhkarCinemaKind}
        autoPlay={adhkarCinemaAutoPlay}
        nativeAudioAlreadyPlaying={adhkarCinemaNativePlaying}
        startedAtMs={adhkarCinemaStartedAtMs}
        onClose={() => {
          RuqyahWorshipBridge.stopActiveAudioService().catch(() => {});
          RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
          setAdhkarCinemaOpen(false);
          setAdhkarCinemaAutoPlay(false);
          setAdhkarCinemaNativePlaying(false);
          setAdhkarCinemaStartedAtMs(undefined);
        }}
      />

      {/* 7B. Full-Screen Synchronized Ayat Al-Sakinah & Ruqyah Cinema — Sheikh Ahmad Al-Nufais */}
      <NufaisCinemaModal
        isOpen={nufaisCinemaOpen}
        initialKind={nufaisCinemaKind}
        autoPlay={nufaisCinemaAutoPlay}
        onClose={() => {
          RuqyahWorshipBridge.clearLaunchTrigger().catch(() => {});
          setNufaisCinemaOpen(false);
          setNufaisCinemaAutoPlay(false);
        }}
      />

      {/* 8. Appearance & Themes Modal */}
      <AppearanceModal
        isOpen={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        readingLayout={readingLayout}
        onSelectReadingLayout={handleSelectReadingLayout}
        themeId={themeId}
        onSelectTheme={handleSelectTheme}
        flipStyle={flipStyle}
        onSelectFlipStyle={handleSelectFlipStyle}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        isTwoPage={isTwoPage}
        onToggleSpread={toggleSpreadMode}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        canGoCover={appPhase === 'reader' && position > 0}
        onGoCover={() => {
          soundEngine.playPageFlip('prev', true);
          handlePositionChange(0);
        }}
        hasInstallPrompt={Boolean(installPrompt)}
        onInstallPwa={async () => {
          if (!installPrompt) return;
          await installPrompt.prompt();
          setInstallPrompt(null);
        }}
      />
      {/* 8. Android Exit Confirmation Dialog */}
      {exitConfirmOpen && (
        <div
          className="exit-confirm-backdrop"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد الخروج من التطبيق"
          onClick={() => setExitConfirmOpen(false)}
        >
          <div className="exit-confirm-card" onClick={(e) => e.stopPropagation()}>
            <img
              src="/art/islam-now-logo.webp"
              alt="إسلام ناو"
              className="exit-confirm-logo"
            />
            <h3>هل تريد الخروج من تطبيق إسلام ناو؟</h3>
            <p>يمكنك البقاء داخل التطبيق أو الخروج بأمان مع استمرار عمل الأذان والتذكيرات في الخلفية.</p>
            <div className="exit-confirm-actions">
              <button
                type="button"
                className="exit-btn-cancel"
                onClick={() => setExitConfirmOpen(false)}
              >
                إلغاء (البقاء)
              </button>
              <button
                type="button"
                className="exit-btn-confirm"
                onClick={() => {
                  setExitConfirmOpen(false);
                  RuqyahWorshipBridge.exitApp().catch(() => {});
                }}
              >
                نعم، خروج
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
