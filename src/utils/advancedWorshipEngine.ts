import type { ObligatoryPrayerId } from './prayerEngine';

export interface IqamahAdvancedSettings {
  enabled: boolean;
  /** Per-prayer delay in minutes between Adhan and Iqamah */
  delayMinutesByPrayer: Record<ObligatoryPrayerId, number>;
  /** Optional reminder midway between Adhan and Iqamah ("الدعاء لا يرد بين الأذان والإقامة") */
  betweenDuaReminderEnabled: boolean;
  /** Selected bundled artwork path OR custom uploaded data URL */
  customImageUrl: string;
  /** Custom primary text displayed on the Iqamah full-screen overlay */
  customText: string;
  /** Secondary subtitle displayed beneath the Iqamah call */
  customSubtitle: string;
}

export interface AdhkarScheduleSettings {
  morningAutoNotify: boolean;
  morningTimeHHMM: string; // e.g., "06:15"
  eveningAutoNotify: boolean;
  eveningTimeHHMM: string; // e.g., "17:15"
}

export interface FridayKahfSettings {
  enabled: boolean;
  timeHHMM: string; // e.g., "09:30"
  alarmSoundEnabled: boolean;
  showFridayBanner: boolean;
}

export interface RandomDhikrReminderSettings {
  enabled: boolean;
  intervalMinutes: 15 | 30 | 60 | 120;
  windowStartHHMM: string; // e.g., "08:00"
  windowEndHHMM: string; // e.g., "22:30"
  includeDuas: boolean;
  includeTasbih: boolean;
  includeIstighfar: boolean;
  playSoftChime: boolean;
}

export interface AdvancedWorshipSettings {
  iqamah: IqamahAdvancedSettings;
  adhkarSchedule: AdhkarScheduleSettings;
  fridayKahf: FridayKahfSettings;
  randomDhikr: RandomDhikrReminderSettings;
  /** Pressing hardware Volume Up or Volume Down immediately stops any active app audio */
  stopAudioOnVolumeKey: boolean;
}

export const ADVANCED_WORSHIP_STORAGE_KEY = 'ruqyah_advanced_worship_v1';

export const IQAMAH_PRESET_IMAGES: { id: string; labelAr: string; url: string }[] = [
  { id: 'iqamah_mihrab', labelAr: 'مِحْرَابُ الصُّفُوفِ وَالإِقَامَةِ (مُوَلَّدٌ خَاصٌّ)', url: '/art/cinema-iqamah-mihrab.webp' },
  { id: 'mihrab_dua', labelAr: 'المِحْرَابُ الذَّهَبِيُّ الخَاشِعُ', url: '/art/mihrab-dua.webp' },
  { id: 'rawdah_madinah', labelAr: 'الرَّوْضَةُ النَّبَوِيَّةُ الشَّرِيفَةُ', url: '/art/rawdah-madinah.webp' },
  { id: 'morning_colonnade', labelAr: 'أَرْوِقَةُ الحَرَمِ المُنِيرَةُ', url: '/art/cinema-morning-colonnade.webp' },
  { id: 'evening_sanctuary', labelAr: 'القُبَّةُ المَسْجِدِيَّةُ اللَّيْلِيَّةُ', url: '/art/cinema-evening-sanctuary.webp' },
];

export const DEFAULT_ADVANCED_WORSHIP_SETTINGS: AdvancedWorshipSettings = {
  iqamah: {
    enabled: true,
    delayMinutesByPrayer: {
      fajr: 20,
      dhuhr: 15,
      asr: 15,
      maghrib: 10,
      isha: 15,
    },
    betweenDuaReminderEnabled: true,
    customImageUrl: '/art/cinema-iqamah-mihrab.webp',
    customText: 'قَدْ قَامَتِ الصَّلَاةُ ۞ قَدْ قَامَتِ الصَّلَاةُ',
    customSubtitle: 'أَقِيمُوا صُفُوفَكُمْ وَتَرَاصُّوا، فَإِنَّ إِقَامَةَ الصَّفِّ مِنْ حُسْنِ الصَّلَاةِ',
  },
  adhkarSchedule: {
    morningAutoNotify: true,
    morningTimeHHMM: '06:15',
    eveningAutoNotify: true,
    eveningTimeHHMM: '17:15',
  },
  fridayKahf: {
    enabled: true,
    timeHHMM: '09:30',
    alarmSoundEnabled: true,
    showFridayBanner: true,
  },
  randomDhikr: {
    enabled: true,
    intervalMinutes: 30,
    windowStartHHMM: '08:00',
    windowEndHHMM: '22:30',
    includeDuas: true,
    includeTasbih: true,
    includeIstighfar: true,
    playSoftChime: false,
  },
  stopAudioOnVolumeKey: true,
};

export function loadAdvancedWorshipSettings(): AdvancedWorshipSettings {
  if (typeof window === 'undefined') return DEFAULT_ADVANCED_WORSHIP_SETTINGS;
  try {
    const raw = localStorage.getItem(ADVANCED_WORSHIP_STORAGE_KEY);
    if (!raw) return DEFAULT_ADVANCED_WORSHIP_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ADVANCED_WORSHIP_SETTINGS,
      ...parsed,
      iqamah: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.iqamah,
        ...(parsed.iqamah || {}),
        delayMinutesByPrayer: {
          ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.iqamah.delayMinutesByPrayer,
          ...(parsed.iqamah?.delayMinutesByPrayer || {}),
        },
      },
      adhkarSchedule: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.adhkarSchedule,
        ...(parsed.adhkarSchedule || {}),
      },
      fridayKahf: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.fridayKahf,
        ...(parsed.fridayKahf || {}),
      },
      randomDhikr: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.randomDhikr,
        ...(parsed.randomDhikr || {}),
      },
    };
  } catch {
    return DEFAULT_ADVANCED_WORSHIP_SETTINGS;
  }
}

export function saveAdvancedWorshipSettings(settings: AdvancedWorshipSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADVANCED_WORSHIP_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export interface RandomDhikrPoolItem {
  category: 'dua' | 'tasbih' | 'istighfar';
  badgeAr: string;
  textAr: string;
}

export const RANDOM_DHIKR_POOL: RandomDhikrPoolItem[] = [
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحٌ وَتَحْمِيدٌ',
    textAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ — كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ ثَقِيلَتَانِ فِي الْمِيزَانِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'البَاقِيَاتُ الصَّالِحَاتُ',
    textAr: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'كَنْزٌ مِنْ كُنُوزِ الجَنَّةِ',
    textAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ وَتَوْبَةٌ',
    textAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'دُعَاءُ ذِي النُّونِ',
    textAr: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'الاسْتِغْفَارُ الجَامِعُ',
    textAr: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءٌ نَبَوِيٌّ جَامِعٌ',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ.',
  },
  {
    category: 'dua',
    badgeAr: 'تَثْبِيتُ القُلُوبِ',
    textAr: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ، وَيَا مُصَرِّفَ الْقُلُوبِ صَرِّفْ قَلْبِي عَلَى طَاعَتِكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'الإِعَانَةُ عَلَى الذِّكْرِ',
    textAr: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'كِفَايَةُ الهَمِّ',
    textAr: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
  },
];

export function pickRandomDhikrItem(settings: RandomDhikrReminderSettings, seed = Date.now()): RandomDhikrPoolItem {
  const allowed = RANDOM_DHIKR_POOL.filter((it) => {
    if (it.category === 'dua' && settings.includeDuas) return true;
    if (it.category === 'tasbih' && settings.includeTasbih) return true;
    if (it.category === 'istighfar' && settings.includeIstighfar) return true;
    return false;
  });
  const pool = allowed.length > 0 ? allowed : RANDOM_DHIKR_POOL;
  const idx = Math.abs(Math.floor(seed * 9301 + 49297)) % pool.length;
  return pool[idx];
}

function parseHHMM(hhmm: string, fallbackH = 8, fallbackM = 0): { h: number; m: number } {
  const [hs, ms] = (hhmm || '').split(':');
  const h = Number.isFinite(Number(hs)) ? Math.max(0, Math.min(23, Number(hs))) : fallbackH;
  const m = Number.isFinite(Number(ms)) ? Math.max(0, Math.min(59, Number(ms))) : fallbackM;
  return { h, m };
}

export interface ExtraNativeAlarmPayload {
  id: number;
  triggerAtMs: number;
  alarmType: 'iqamah' | 'kahf' | 'adhkar_morning' | 'adhkar_evening' | 'random_dhikr';
  titleAr: string;
  bodyAr: string;
  prayerId?: string;
  prayerNameAr?: string;
  playSound: boolean;
  audioPath: string;
}

/**
 * Builds upcoming native Android alarms for:
 * 1. Automatic Iqamah (`N` minutes after each scheduled Adhan + optional midway Dua reminder)
 * 2. Friday Surah Al-Kahf reminder (weekly Friday at user's chosen time, with optional Alarm sound)
 * 3. Morning & Evening Adhkar visual cinema schedule notifications
 * 4. Periodic randomized Duas, Tasbih & Istighfar reminders
 */
export function buildExtraNativeAlarms(options: {
  advanced: AdvancedWorshipSettings;
  upcomingAdhans: Array<{
    triggerAtMs: number;
    prayerId: string;
    prayerNameAr: string;
  }>;
  now?: Date;
}): ExtraNativeAlarmPayload[] {
  const { advanced, upcomingAdhans, now = new Date() } = options;
  const nowMs = now.getTime();
  const list: ExtraNativeAlarmPayload[] = [];

  // 1. Iqamah alarms + midway "Dua between Adhan & Iqamah"
  if (advanced.iqamah.enabled) {
    upcomingAdhans.forEach((ad, idx) => {
      const pid = ad.prayerId as ObligatoryPrayerId;
      const delayMins = Math.max(1, Math.min(90, advanced.iqamah.delayMinutesByPrayer[pid] ?? 15));
      const iqamahAtMs = ad.triggerAtMs + delayMins * 60_000;
      if (iqamahAtMs > nowMs + 2000) {
        list.push({
          id: 3000 + idx,
          triggerAtMs: iqamahAtMs,
          alarmType: 'iqamah',
          titleAr: `إِقَامَةُ صَلَاةِ ${ad.prayerNameAr}`,
          bodyAr: advanced.iqamah.customText || 'قَدْ قَامَتِ الصَّلَاةُ، قَدْ قَامَتِ الصَّلَاةُ',
          prayerId: ad.prayerId,
          prayerNameAr: ad.prayerNameAr,
          playSound: true,
          audioPath: 'public/audio/iqamah_alafasy.mp3',
        });
      }

      if (advanced.iqamah.betweenDuaReminderEnabled && delayMins >= 6) {
        const midwayMs = ad.triggerAtMs + Math.floor((delayMins * 60_000) / 2);
        if (midwayMs > nowMs + 2000) {
          list.push({
            id: 3200 + idx,
            triggerAtMs: midwayMs,
            alarmType: 'random_dhikr',
            titleAr: `مَا بَيْنَ الأَذَانِ وَالإِقَامَةِ (${ad.prayerNameAr})`,
            bodyAr: '«الدُّعَاءُ لَا يُرَدُّ بَيْنَ الأَذَانِ وَالإِقَامَةِ» — اغتنم هذه الدقائق المباركة بالدعاء.',
            playSound: false,
            audioPath: '',
          });
        }
      }
    });
  }

  // 2. Friday Surah Al-Kahf weekly reminder (find next Friday within 8 days)
  if (advanced.fridayKahf.enabled) {
    const { h, m } = parseHHMM(advanced.fridayKahf.timeHHMM, 9, 30);
    for (let d = 0; d <= 7; d++) {
      const cand = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (cand.getDay() === 5 && cand.getTime() > nowMs + 2000) {
        list.push({
          id: 4001,
          triggerAtMs: cand.getTime(),
          alarmType: 'kahf',
          titleAr: 'نُورُ الجُمُعَةِ • تَذْكِيرٌ بِقِرَاءَةِ سُورَةِ الكَهْفِ',
          bodyAr: '«مَنْ قَرَأَ سُورَةَ الْكَهْفِ فِي يَوْمِ الْجُمُعَةِ أَضَاءَ لَهُ مِنَ النُّورِ مَا بَيْنَ الْجُمُعَتَيْنِ» — اضغط لفتح السورة في المصحف مباشرةً.',
          playSound: advanced.fridayKahf.alarmSoundEnabled,
          audioPath: 'public/audio/salawat_alafasy.mp3',
        });
        break;
      }
    }
  }

  // 3. Morning & Evening Adhkar Cinema Notifications (next 2 days)
  for (let d = 0; d <= 1; d++) {
    if (advanced.adhkarSchedule.morningAutoNotify) {
      const { h, m } = parseHHMM(advanced.adhkarSchedule.morningTimeHHMM, 6, 15);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4100 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'adhkar_morning',
          titleAr: 'حَانَ مَوْعِدُ أَذْكَارِ الصَّبَاحِ (بِصَوْتِ العَفَاسِي)',
          bodyAr: 'افتح العرض المرئي المتزامن لأذكار الصباح بالصوت والصورة والكتابة.',
          playSound: true,
          audioPath: 'public/audio/accu_badge_chime.mp3',
        });
      }
    }
    if (advanced.adhkarSchedule.eveningAutoNotify) {
      const { h, m } = parseHHMM(advanced.adhkarSchedule.eveningTimeHHMM, 17, 15);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4110 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'adhkar_evening',
          titleAr: 'حَانَ مَوْعِدُ أَذْكَارِ المَسَاءِ (بِصَوْتِ العَفَاسِي)',
          bodyAr: 'افتح العرض المرئي المتزامن لأذكار المساء بالصوت والصورة والكتابة.',
          playSound: true,
          audioPath: 'public/audio/accu_badge_chime.mp3',
        });
      }
    }
  }

  // 4. Randomized Duas, Tasbih & Istighfar periodic reminders (next 24 slots)
  if (advanced.randomDhikr.enabled) {
    const { h: sh, m: sm } = parseHHMM(advanced.randomDhikr.windowStartHHMM, 8, 0);
    const { h: eh, m: em } = parseHHMM(advanced.randomDhikr.windowEndHHMM, 22, 30);
    const startMins = sh * 60 + sm;
    const endMins = Math.max(startMins + 30, eh * 60 + em);
    const step = Math.max(15, advanced.randomDhikr.intervalMinutes || 30);

    let count = 0;
    for (let d = 0; d <= 1 && count < 24; d++) {
      const dayBase = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 0, 0, 0, 0);
      for (let mins = startMins; mins <= endMins && count < 24; mins += step) {
        // Add subtle ±3 min jitter so it feels genuinely organic & randomized
        const jitterMin = ((mins * 7 + d * 13) % 5) - 2;
        const tMs = dayBase.getTime() + (mins + jitterMin) * 60_000;
        if (tMs <= nowMs + 5000) continue;
        // Skip if within ±5 minutes of any Adhan or Iqamah
        const nearPrayer = upcomingAdhans.some((a) => Math.abs(a.triggerAtMs - tMs) <= 5 * 60_000);
        if (nearPrayer) continue;

        const chosen = pickRandomDhikrItem(advanced.randomDhikr, tMs + count);
        list.push({
          id: 5000 + count,
          triggerAtMs: tMs,
          alarmType: 'random_dhikr',
          titleAr: `۞ ${chosen.badgeAr}`,
          bodyAr: chosen.textAr,
          playSound: advanced.randomDhikr.playSoftChime,
          audioPath: 'public/audio/accu_badge_chime.mp3',
        });
        count++;
      }
    }
  }

  return list;
}

/**
 * Broadcasts a universal stop signal across WebView components AND native Android service/TTS
 * whenever hardware Volume Up / Volume Down is pressed (or user taps Emergency Audio Stop).
 */
export function stopAllAppAudioGlobally(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio'));
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    // Also pause any stray <audio> or <video> tags in the DOM
    document.querySelectorAll('audio, video').forEach((el) => {
      try {
        (el as HTMLMediaElement).pause();
      } catch {
        // ignore
      }
    });
  }
}
