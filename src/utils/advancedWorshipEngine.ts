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
  /** Auto-display Sleep Adhkar at a scheduled bedtime — OFF by default */
  sleepAutoNotify: boolean;
  sleepTimeHHMM: string; // e.g., "22:00"
}

export interface NufaisAutoScheduleSettings {
  /** Auto-launch Ayat Al-Sakinah (Sheikh Ahmad Al-Nufais) visual+audio overlay — OFF by default */
  sakinahEnabled: boolean;
  sakinahTimeHHMM: string; // e.g., "21:30"
  /** Auto-launch Ruqyah Shariah (Sheikh Ahmad Al-Nufais) visual+audio overlay — OFF by default */
  ruqyahEnabled: boolean;
  ruqyahTimeHHMM: string; // e.g., "20:00"
}

export interface FridayKahfSettings {
  enabled: boolean;
  timeHHMM: string; // e.g., "09:30"
  alarmSoundEnabled: boolean;
  showFridayBanner: boolean;
}

export interface DuhaReminderSettings {
  enabled: boolean;
  /** 'after_sunrise' automatically schedules Duha N minutes after sunrise; 'fixed_time' uses fixedTimeHHMM */
  mode: 'after_sunrise' | 'fixed_time';
  minutesAfterSunrise: number; // default 20 mins after sunrise
  fixedTimeHHMM: string; // e.g., "08:30"
  showOverlay: boolean;
}

export interface RandomDhikrReminderSettings {
  enabled: boolean;
  /** Any interval in minutes (e.g. 5, 10, 15, 30, 45, 60, 120) */
  intervalMinutes: number;
  windowStartHHMM: string; // e.g., "08:00"
  windowEndHHMM: string; // e.g., "22:30"
  includeDuas: boolean;
  includeTasbih: boolean;
  includeIstighfar: boolean;
  playSoftChime: boolean;
  /** Show compact custom-designed overlay box with close button on top of screen */
  showScreenOverlay: boolean;
}

export interface AdvancedWorshipSettings {
  iqamah: IqamahAdvancedSettings;
  adhkarSchedule: AdhkarScheduleSettings;
  nufaisAutoSchedule: NufaisAutoScheduleSettings;
  fridayKahf: FridayKahfSettings;
  duha: DuhaReminderSettings;
  randomDhikr: RandomDhikrReminderSettings;
  /** Pressing hardware Volume Up or Volume Down immediately stops Adhan/Iqamah audio */
  stopAudioOnVolumeKey: boolean;
  /** Automatically reset Adhkar counters to 0 whenever exiting an Adhkar section */
  autoResetAdhkarOnExit: boolean;
}

export const ADVANCED_WORSHIP_STORAGE_KEY = 'ruqyah_advanced_worship_v1';

export const DUHA_BIRD_AUDIO_URL = '/audio/duha_bird_real.mp3';
export const DUHA_BIRD_NATIVE_ASSET_PATH = 'public/audio/duha_bird_real.mp3';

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
    sleepAutoNotify: false,
    sleepTimeHHMM: '22:00',
  },
  nufaisAutoSchedule: {
    sakinahEnabled: false,
    sakinahTimeHHMM: '21:30',
    ruqyahEnabled: false,
    ruqyahTimeHHMM: '20:00',
  },
  fridayKahf: {
    enabled: true,
    timeHHMM: '09:30',
    alarmSoundEnabled: true,
    showFridayBanner: true,
  },
  duha: {
    enabled: true,
    mode: 'after_sunrise',
    minutesAfterSunrise: 20,
    fixedTimeHHMM: '08:30',
    showOverlay: true,
  },
  randomDhikr: {
    enabled: true,
    intervalMinutes: 30,
    windowStartHHMM: '08:00',
    windowEndHHMM: '22:30',
    includeDuas: true,
    includeTasbih: true,
    includeIstighfar: true,
    playSoftChime: true,
    showScreenOverlay: true,
  },
  stopAudioOnVolumeKey: true,
  autoResetAdhkarOnExit: true,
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
      nufaisAutoSchedule: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.nufaisAutoSchedule,
        ...(parsed.nufaisAutoSchedule || {}),
      },
      fridayKahf: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.fridayKahf,
        ...(parsed.fridayKahf || {}),
      },
      duha: {
        ...DEFAULT_ADVANCED_WORSHIP_SETTINGS.duha,
        ...(parsed.duha || {}),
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
  {
    category: 'tasbih',
    badgeAr: 'تَهْلِيلٌ وَتَوْحِيدٌ',
    textAr: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحٌ مُضَاعَفٌ',
    textAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَطْهِيرُ القَلْبِ',
    textAr: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'سَيِّدُ الاسْتِغْفَارِ',
    textAr: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ وَرَحْمَةٌ',
    textAr: 'رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ يَوْمِيٌّ',
    textAr: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ — مِائَةَ مَرَّةٍ فِي الْيَوْمِ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الرِّزْقِ وَالعِلْمِ',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الهِدَايَةِ وَالغِنَى',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الخَيْرِ فِي الدَّارَيْنِ',
    textAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ تَفْرِيجِ الكَرْبِ',
    textAr: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الشِّفَاءِ وَالعَافِيَةِ',
    textAr: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ التَّيْسِيرِ',
    textAr: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً.',
  },
  // --- Rich Diverse Expansion (Tasbih, Istighfar & Selected Duas) ---
  {
    category: 'tasbih',
    badgeAr: 'غِرَاسُ الجَنَّةِ',
    textAr: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ — أَحَبُّ الْكَلَامِ إِلَى اللَّهِ أَرْبَعٌ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحُ المَلَائِكَةِ',
    textAr: 'سُبُّوحٌ قُدُّوسٌ رَبُّ الْمَلَائِكَةِ وَالرُّوحِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَعْظِيمُ اللَّهِ',
    textAr: 'سُبْحَانَ ذِي الْجَبَرُوتِ وَالْمَلَكُوتِ وَالْكِبْرِيَاءِ وَالْعَظَمَةِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'الشُّكْرُ وَالحَمْدُ',
    textAr: 'الْحَمْدُ لِلَّهِ حَمْداً كَثِيراً طَيِّباً مُبَارَكاً فِيهِ، مُبَارَكاً عَلَيْهِ، كَمَا يُحِبُّ رَبُّنَا وَيَرْضَى.',
  },
  {
    category: 'tasbih',
    badgeAr: 'الحَمْدُ عَلَى كُلِّ حَالٍ',
    textAr: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ، وَالْحَمْدُ لِلَّهِ عَلَى كُلِّ حَالٍ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَوْحِيدٌ وَثَنَاءٌ',
    textAr: 'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحٌ وَبَرَكَةٌ',
    textAr: 'اللَّهُ أَكْبَرُ كَبِيراً، وَالْحَمْدُ لِلَّهِ كَثِيراً، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلاً.',
  },
  {
    category: 'tasbih',
    badgeAr: 'ذِكْرُ الرِّضَا',
    textAr: 'رَضِيتُ بِاللَّهِ رَبّاً، وَبِالْإِسْلَامِ دِيناً، وَبِمُحَمَّدٍ ﷺ نَبِيّاً وَرَسُولاً.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحُ العَفْوِ',
    textAr: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'التَّوَكُّلُ وَالتَّفْوِيضُ',
    textAr: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'مِلْءُ المِيزَانِ',
    textAr: 'الْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ، وَسُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ تَمْلَآَنِ مَا بَيْنَ السَّمَاوَاتِ وَالْأَرْضِ.',
  },
  {
    category: 'tasbih',
    badgeAr: 'تَسْبِيحُ التَّقْدِيسِ',
    textAr: 'سُبْحَانَ الْمَلِكِ الْقُدُّوسِ، رَبِّ الْمَلَائِكَةِ وَالرُّوحِ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارُ المَغْفِرَةِ وَالرِّزْقِ',
    textAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ — فَمَنْ لَزِمَ الاسْتِغْفَارَ جَعَلَ اللَّهُ لَهُ مِنْ كُلِّ ضِيقٍ مَخْرَجاً.',
  },
  {
    category: 'istighfar',
    badgeAr: 'دُعَاءُ المَغْفِرَةِ وَالرَّحْمَةِ',
    textAr: 'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'طَلَبُ العَفْوِ',
    textAr: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ كَرِيمٌ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ لِلْوَالِدَيْنِ وَالمُؤْمِنِينَ',
    textAr: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'التَّوْبَةُ الصَّادِقَةُ',
    textAr: 'اللَّهُمَّ اغْفِرْ لِي خَطِيئَتِي وَجَهْلِي وَإِسْرَافِي فِي أَمْرِي وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ جَامِعٌ',
    textAr: 'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْماً كَثِيراً وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي.',
  },
  {
    category: 'istighfar',
    badgeAr: 'رَجَاءُ الرَّحْمَةِ',
    textAr: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'اسْتِغْفَارٌ لِجَمِيعِ الذُّنُوبِ',
    textAr: 'أَسْتَغْفِرُ اللَّهَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهُ وَأَتُوبُ إِلَيْهِ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'مَحْوُ الخَطَايَا',
    textAr: 'اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ.',
  },
  {
    category: 'istighfar',
    badgeAr: 'سُؤَالُ التَّوْبَةِ وَالهِدَايَةِ',
    textAr: 'اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَاهْدِنِي وَعَافِنِي وَارْزُقْنِي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ كِفَايَةِ الدَّيْنِ وَالهَمِّ',
    textAr: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الحِفْظِ وَالتَّحْصِينِ',
    textAr: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ زَوَالِ الهَمِّ وَالحَزَنِ',
    textAr: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ دَوَامِ النِّعْمَةِ',
    textAr: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ انْشِرَاحِ الصَّدْرِ',
    textAr: 'رَبِّ اشْرَحْ لِي صَدْرِي، وَيَسِّرْ لِي أَمْرِي، وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ القُرْآنِ رَبِيعِ القَلْبِ',
    textAr: 'اللَّهُمَّ اجْعَلِ الْقُرْآنَ الْعَظِيمَ رَبِيعَ قَلْبِي، وَنُورَ صَدْرِي، وَجَلَاءَ حُزْنِي، وَذَهَابَ هَمِّي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ صَلَاحِ الدِّينِ وَالدُّنْيَا',
    textAr: 'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ حُسْنِ الخَاتِمَةِ',
    textAr: 'اللَّهُمَّ اجْعَلْ خَيْرَ عُمْرِي آخِرَهُ، وَخَيْرَ عَمَلِي خَوَاتِيمَهُ، وَخَيْرَ أَيَّامِي يَوْمَ أَلْقَاكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ جَوَامِعِ الخَيْرِ',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنَ الْخَيْرِ كُلِّهِ عَاجِلِهِ وَآجِلِهِ مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ، وَأَعُوذُ بِكَ مِنَ الشَّرِّ كُلِّهِ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الرَّحْمَةِ وَالرَّشَادِ',
    textAr: 'رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَداً.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الثَّبَاتِ عَلَى الهُدَى',
    textAr: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الذُّرِّيَّةِ وَالأَهْلِ',
    textAr: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَاماً.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الإِقَامَةِ عَلَى الصَّلَاةِ',
    textAr: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ العِلْمِ وَالفَهْمِ',
    textAr: 'رَبِّ زِدْنِي عِلْماً، وَاللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي وَعَلِّمْنِي مَا يَنْفَعُنِي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ النُّورِ وَالسَّكِينَةِ',
    textAr: 'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُوراً، وَفِي سَمْعِي نُوراً، وَفِي بَصَرِي نُوراً، وَمِنْ فَوْقِي نُوراً، وَمِنْ تَحْتِي نُوراً.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ حُبِّ اللَّهِ',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ، وَحُبَّ مَنْ يُحِبُّكَ، وَحُبَّ عَمَلٍ يُقَرِّبُنِي إِلَى حُبِّكَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ السَّتْرِ وَالأَمَانِ',
    textAr: 'اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، وَاحْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ الجَنَّةِ وَالنَّجَاةِ',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ، وَأَعُوذُ بِكَ مِنَ النَّارِ وَمَا قَرَّبَ إِلَيْهَا مِنْ قَوْلٍ أَوْ عَمَلٍ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ التَّحْصِينِ بِكَلِمَاتِ اللَّهِ',
    textAr: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ رَجَاءِ رَحْمَةِ اللَّهِ',
    textAr: 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ.',
  },
  {
    category: 'dua',
    badgeAr: 'دُعَاءُ التَّوْفِيقِ وَالسَّدَادِ',
    textAr: 'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي، وَأَلْهِمْنِي رُشْدِي، وَأَعِذْنِي مِنْ شَرِّ نَفْسِي.',
  },
];

function getAllowedDhikrPool(settings: RandomDhikrReminderSettings): RandomDhikrPoolItem[] {
  const allowed = RANDOM_DHIKR_POOL.filter((it) => {
    if (it.category === 'dua' && settings.includeDuas) return true;
    if (it.category === 'tasbih' && settings.includeTasbih) return true;
    if (it.category === 'istighfar' && settings.includeIstighfar) return true;
    return false;
  });
  return allowed.length > 0 ? allowed : RANDOM_DHIKR_POOL;
}

/**
 * Produces a Fisher-Yates shuffled copy of the allowed Dhikr pool so scheduled reminders
 * cycle through all 60+ distinct Tasbihat, Istighfar & Duas with ZERO immediate repetition!
 */
export function buildShuffledDhikrRotation(
  settings: RandomDhikrReminderSettings,
  seed = Date.now()
): RandomDhikrPoolItem[] {
  const arr = [...getAllowedDhikrPool(settings)];
  let s = Math.abs(Math.floor(seed)) || 1234567;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function pickRandomDhikrItem(settings: RandomDhikrReminderSettings, seed = Date.now()): RandomDhikrPoolItem {
  const pool = getAllowedDhikrPool(settings);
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
  alarmType:
    | 'iqamah'
    | 'duha'
    | 'kahf'
    | 'adhkar_morning'
    | 'adhkar_evening'
    | 'adhkar_sleep'
    | 'nufais_sakinah'
    | 'nufais_ruqyah'
    | 'random_dhikr';
  titleAr: string;
  bodyAr: string;
  prayerId?: string;
  prayerNameAr?: string;
  playSound: boolean;
  showOverlay?: boolean;
  audioPath: string;
}

/**
 * Builds upcoming native Android alarms for:
 * 1. Automatic Iqamah (`N` minutes after each scheduled Adhan + optional midway Dua reminder)
 * 2. Duha Prayer reminder with real natural bird singing audio (after sunrise or custom time)
 * 3. Friday Surah Al-Kahf reminder (weekly Friday at user's chosen time, with optional Alarm sound)
 * 4. Morning & Evening Adhkar visual cinema schedule notifications
 * 5. Periodic randomized Duas, Tasbih & Istighfar screen overlay reminders
 */
export function buildExtraNativeAlarms(options: {
  advanced: AdvancedWorshipSettings;
  upcomingAdhans: Array<{
    triggerAtMs: number;
    prayerId: string;
    prayerNameAr: string;
  }>;
  upcomingSunrises?: number[];
  now?: Date;
}): ExtraNativeAlarmPayload[] {
  const { advanced, upcomingAdhans, upcomingSunrises = [], now = new Date() } = options;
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
          showOverlay: false,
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
            showOverlay: true,
            audioPath: '',
          });
        }
      }
    });
  }

  // 2. Duha Prayer Reminder with REAL natural bird singing audio (next 7 days)
  if (advanced.duha.enabled) {
    if (advanced.duha.mode === 'after_sunrise' && upcomingSunrises.length > 0) {
      const offsetMs = Math.max(10, Math.min(180, advanced.duha.minutesAfterSunrise || 20)) * 60_000;
      upcomingSunrises.slice(0, 7).forEach((sunriseMs, dIdx) => {
        const duhaMs = sunriseMs + offsetMs;
        if (duhaMs > nowMs + 2000) {
          list.push({
            id: 3600 + dIdx,
            triggerAtMs: duhaMs,
            alarmType: 'duha',
            titleAr: '☀️ حَانَ وَقْتُ صَلَاةِ الضُّحَى',
            bodyAr: 'صَلَاةُ الأَوَّابِينَ — ركعتان تُجزئان عن صدقة كل مفصل من جسمك.',
            playSound: true,
            showOverlay: advanced.duha.showOverlay,
            audioPath: DUHA_BIRD_NATIVE_ASSET_PATH,
          });
        }
      });
    } else {
      const { h, m } = parseHHMM(advanced.duha.fixedTimeHHMM, 8, 30);
      for (let d = 0; d < 7; d++) {
        const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
        if (t.getTime() > nowMs + 2000) {
          list.push({
            id: 3600 + d,
            triggerAtMs: t.getTime(),
            alarmType: 'duha',
            titleAr: '☀️ حَانَ وَقْتُ صَلَاةِ الضُّحَى',
            bodyAr: 'صَلَاةُ الأَوَّابِينَ — ركعتان تُجزئان عن صدقة كل مفصل من جسمك.',
            playSound: true,
            showOverlay: advanced.duha.showOverlay,
            audioPath: DUHA_BIRD_NATIVE_ASSET_PATH,
          });
        }
      }
    }
  }

  // 3. Friday Surah Al-Kahf weekly reminder (find next Friday within 8 days)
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
          showOverlay: false,
          audioPath: 'public/audio/salawat_alafasy.mp3',
        });
        break;
      }
    }
  }

  // 4. Morning & Evening Adhkar Cinema Notifications (next 7 days)
  for (let d = 0; d < 7; d++) {
    if (advanced.adhkarSchedule.morningAutoNotify) {
      const { h, m } = parseHHMM(advanced.adhkarSchedule.morningTimeHHMM, 6, 15);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4100 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'adhkar_morning',
          titleAr: '☀️ حَانَ مَوْعِدُ أَذْكَارِ الصَّبَاحِ (بِصَوْتِ العَفَاسِي)',
          bodyAr: 'تعمل الآن تلقائياً بالصوت والصور والكتابة المتزامنة.',
          playSound: true,
          showOverlay: false,
          audioPath: 'public/audio/adhkar/morning_alafasy.mp3',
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
          titleAr: '🌙 حَانَ مَوْعِدُ أَذْكَارِ المَسَاءِ (بِصَوْتِ العَفَاسِي)',
          bodyAr: 'تعمل الآن تلقائياً بالصوت والصور والكتابة المتزامنة.',
          playSound: true,
          showOverlay: false,
          audioPath: 'public/audio/adhkar/evening_alafasy.mp3',
        });
      }
    }
    if (advanced.adhkarSchedule.sleepAutoNotify) {
      const { h, m } = parseHHMM(advanced.adhkarSchedule.sleepTimeHHMM, 22, 0);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4120 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'adhkar_sleep',
          titleAr: '🌌 حَانَ مَوْعِدُ أَذْكَارِ النَّوْمِ التِّلْقَائِيَّةِ',
          bodyAr: 'تُعرض الآن أذكار النوم المباركة للحفظ والطمأنينة قبل النوم.',
          playSound: false,
          showOverlay: true,
          audioPath: '',
        });
      }
    }
    if (advanced.nufaisAutoSchedule?.sakinahEnabled) {
      const { h, m } = parseHHMM(advanced.nufaisAutoSchedule.sakinahTimeHHMM, 21, 30);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4130 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'nufais_sakinah',
          titleAr: '✨ آيَاتُ السَّكِينَةِ (بِصَوْتِ الشَّيْخِ أَحْمَد النُّفَيْس)',
          bodyAr: 'تعمل الآن تلقائياً بالصوت والصور والتركيز كلمةً بكلمة.',
          playSound: false,
          showOverlay: true,
          audioPath: '',
        });
      }
    }
    if (advanced.nufaisAutoSchedule?.ruqyahEnabled) {
      const { h, m } = parseHHMM(advanced.nufaisAutoSchedule.ruqyahTimeHHMM, 20, 0);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m, 0, 0);
      if (t.getTime() > nowMs + 2000) {
        list.push({
          id: 4140 + d,
          triggerAtMs: t.getTime(),
          alarmType: 'nufais_ruqyah',
          titleAr: '🛡️ الرُّقْيَةُ الشَّرْعِيَّةُ (بِصَوْتِ الشَّيْخِ أَحْمَد النُّفَيْس)',
          bodyAr: 'تعمل الآن تلقائياً بالصوت والصور والتركيز كلمةً بكلمة.',
          playSound: false,
          showOverlay: true,
          audioPath: '',
        });
      }
    }
  }

  // 5. Randomized Duas, Tasbih & Istighfar periodic screen overlay reminders (next 48 slots — zero repetition!)
  if (advanced.randomDhikr.enabled) {
    const { h: sh, m: sm } = parseHHMM(advanced.randomDhikr.windowStartHHMM, 8, 0);
    const { h: eh, m: em } = parseHHMM(advanced.randomDhikr.windowEndHHMM, 22, 30);
    const startMins = sh * 60 + sm;
    const endMins = Math.max(startMins + 30, eh * 60 + em);
    const step = Math.max(5, Math.min(240, Math.round(advanced.randomDhikr.intervalMinutes || 30)));
    const daySeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    const shuffledPool = buildShuffledDhikrRotation(advanced.randomDhikr, daySeed);

    let count = 0;
    for (let d = 0; d <= 3 && count < 48; d++) {
      const dayBase = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 0, 0, 0, 0);
      for (let mins = startMins; mins <= endMins && count < 48; mins += step) {
        const tMs = dayBase.getTime() + mins * 60_000;
        if (tMs <= nowMs + 5000) continue;
        // Skip if within ±5 minutes of any Adhan
        const nearPrayer = upcomingAdhans.some((a) => Math.abs(a.triggerAtMs - tMs) <= 5 * 60_000);
        if (nearPrayer) continue;

        const chosen = shuffledPool[count % shuffledPool.length];
        list.push({
          id: 5000 + count,
          triggerAtMs: tMs,
          alarmType: 'random_dhikr',
          titleAr: `۞ ${chosen.badgeAr}`,
          bodyAr: chosen.textAr,
          playSound: advanced.randomDhikr.playSoftChime,
          showOverlay: advanced.randomDhikr.showScreenOverlay,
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
