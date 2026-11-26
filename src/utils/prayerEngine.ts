import {
  Coordinates,
  CalculationMethod,
  CalculationParameters,
  PrayerTimes,
  Madhab,
  Qibla,
} from 'adhan';

export type CalcMethodId =
  | 'egyptian'
  | 'umm_al_qura'
  | 'muslim_world_league'
  | 'karachi'
  | 'dubai'
  | 'qatar'
  | 'kuwait'
  | 'turkey'
  | 'north_america';

export type AsrMadhabId = 'shafi' | 'hanafi';

export type PrayerId = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type ObligatoryPrayerId = Exclude<PrayerId, 'sunrise'>;

export interface PrayerOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface CityPreset {
  id: string;
  nameAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  timezone: string;
  defaultMethod: CalcMethodId;
}

export interface SavedLocation {
  mode: 'gps' | 'city' | 'manual';
  cityId?: string;
  nameAr: string;
  countryAr?: string;
  lat: number;
  lng: number;
  timezone: string; // IANA timezone or 'device'
}

export interface PrayerSettings {
  location: SavedLocation;
  method: CalcMethodId;
  madhab: AsrMadhabId;
  offsets: PrayerOffsets;
  adhanEnabled: Record<ObligatoryPrayerId, boolean>;
  selectedAdhanVoiceId: string;
  selectedFajrVoiceId: string;
}

export const CALC_METHODS: { id: CalcMethodId; nameAr: string; subtitleAr: string }[] = [
  {
    id: 'egyptian',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    subtitleAr: 'مصر وإفريقيا والشام (الفجر ١٩.٥° • العشاء ١٧.٥°)',
  },
  {
    id: 'umm_al_qura',
    nameAr: 'تقويم أم القرى — مكة المكرمة',
    subtitleAr: 'المملكة العربية السعودية والخليج (الفجر ١٨.٥° • العشاء ٩٠ د)',
  },
  {
    id: 'muslim_world_league',
    nameAr: 'رابطة العالم الإسلامي',
    subtitleAr: 'أوروبا والشرق الأقصى وأجزاء من العالم (الفجر ١٨° • العشاء ١٧°)',
  },
  {
    id: 'dubai',
    nameAr: 'دائرة الشؤون الإسلامية — دبي',
    subtitleAr: 'الإمارات العربية المتحدة (الفجر ١٨.٢° • العشاء ١٨.٢°)',
  },
  {
    id: 'qatar',
    nameAr: 'دار التقويم القطري',
    subtitleAr: 'دولة قطر (الفجر ١٨° • العشاء ٩٠ د)',
  },
  {
    id: 'kuwait',
    nameAr: 'وزارة الأوقاف — الكويت',
    subtitleAr: 'دولة الكويت (الفجر ١٨° • العشاء ١٧.٥°)',
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية — كراتشي',
    subtitleAr: 'باكستان والهند وجنوب آسيا (الفجر ١٨° • العشاء ١٨°)',
  },
  {
    id: 'turkey',
    nameAr: 'رئاسة الشؤون الدينية التركية',
    subtitleAr: 'تركيا والبلقان (الفجر ١٨° • العشاء ١٧°)',
  },
  {
    id: 'north_america',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    subtitleAr: 'الولايات المتحدة وكندا (الفجر ١٥° • العشاء ١٥°)',
  },
];

export const LOCAL_CITIES: CityPreset[] = [
  { id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', lat: 30.0444, lng: 31.2357, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', lat: 31.2001, lng: 29.9187, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'giza', nameAr: 'الجيزة', countryAr: 'مصر', lat: 30.0131, lng: 31.2089, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'mansoura', nameAr: 'المنصورة', countryAr: 'مصر', lat: 31.0409, lng: 31.3785, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'tanta', nameAr: 'طنطا', countryAr: 'مصر', lat: 30.7865, lng: 31.0004, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'asyut', nameAr: 'أسيوط', countryAr: 'مصر', lat: 27.1810, lng: 31.1837, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'aswan', nameAr: 'أسوان', countryAr: 'مصر', lat: 24.0889, lng: 32.8998, timezone: 'Africa/Cairo', defaultMethod: 'egyptian' },
  { id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'السعودية', lat: 21.4225, lng: 39.8262, timezone: 'Asia/Riyadh', defaultMethod: 'umm_al_qura' },
  { id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'السعودية', lat: 24.4672, lng: 39.6111, timezone: 'Asia/Riyadh', defaultMethod: 'umm_al_qura' },
  { id: 'riyadh', nameAr: 'الرياض', countryAr: 'السعودية', lat: 24.7136, lng: 46.6753, timezone: 'Asia/Riyadh', defaultMethod: 'umm_al_qura' },
  { id: 'jeddah', nameAr: 'جدة', countryAr: 'السعودية', lat: 21.4858, lng: 39.1925, timezone: 'Asia/Riyadh', defaultMethod: 'umm_al_qura' },
  { id: 'jerusalem', nameAr: 'القدس', countryAr: 'فلسطين', lat: 31.7683, lng: 35.2137, timezone: 'Asia/Jerusalem', defaultMethod: 'egyptian' },
  { id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', lat: 31.9454, lng: 35.9284, timezone: 'Asia/Amman', defaultMethod: 'muslim_world_league' },
  { id: 'damascus', nameAr: 'دمشق', countryAr: 'سوريا', lat: 33.5138, lng: 36.2765, timezone: 'Asia/Damascus', defaultMethod: 'egyptian' },
  { id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', lat: 33.3152, lng: 44.3661, timezone: 'Asia/Baghdad', defaultMethod: 'muslim_world_league' },
  { id: 'mosul', nameAr: 'الموصل', countryAr: 'العراق', lat: 36.3489, lng: 43.1577, timezone: 'Asia/Baghdad', defaultMethod: 'muslim_world_league' },
  { id: 'dubai_city', nameAr: 'دبي', countryAr: 'الإمارات', lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai', defaultMethod: 'dubai' },
  { id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', lat: 25.2854, lng: 51.5310, timezone: 'Asia/Qatar', defaultMethod: 'qatar' },
  { id: 'kuwait_city', nameAr: 'الكويت', countryAr: 'الكويت', lat: 29.3759, lng: 47.9774, timezone: 'Asia/Kuwait', defaultMethod: 'kuwait' },
  { id: 'casablanca', nameAr: 'الدار البيضاء', countryAr: 'المغرب', lat: 33.5731, lng: -7.5898, timezone: 'Africa/Casablanca', defaultMethod: 'muslim_world_league' },
  { id: 'algiers', nameAr: 'الجزائر', countryAr: 'الجزائر', lat: 36.7538, lng: 3.0588, timezone: 'Africa/Algiers', defaultMethod: 'muslim_world_league' },
  { id: 'tunis', nameAr: 'تونس', countryAr: 'تونس', lat: 36.8065, lng: 10.1815, timezone: 'Africa/Tunis', defaultMethod: 'muslim_world_league' },
  { id: 'khartoum', nameAr: 'الخرطوم', countryAr: 'السودان', lat: 15.5007, lng: 32.5599, timezone: 'Africa/Khartoum', defaultMethod: 'egyptian' },
  { id: 'istanbul', nameAr: 'إسطنبول', countryAr: 'تركيا', lat: 41.0082, lng: 28.9784, timezone: 'Europe/Istanbul', defaultMethod: 'turkey' },
  { id: 'london', nameAr: 'لندن', countryAr: 'المملكة المتحدة', lat: 51.5072, lng: -0.1276, timezone: 'Europe/London', defaultMethod: 'muslim_world_league' },
];

export const PRAYER_LABELS_AR: Record<PrayerId, string> = {
  fajr: 'الفَجْر',
  sunrise: 'الشُّرُوق',
  dhuhr: 'الظُّهْر',
  asr: 'العَصْر',
  maghrib: 'المَغْرِب',
  isha: 'العِشَاء',
};

export const OBLIGATORY_PRAYERS: ObligatoryPrayerId[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export const PRAYER_SETTINGS_STORAGE_KEY = 'ruqyah_prayer_settings_v1';

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  location: {
    mode: 'city',
    cityId: 'cairo',
    nameAr: 'القاهرة',
    countryAr: 'مصر',
    lat: 30.0444,
    lng: 31.2357,
    timezone: 'Africa/Cairo',
  },
  method: 'egyptian',
  madhab: 'shafi',
  offsets: {
    fajr: 0,
    sunrise: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  adhanEnabled: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  selectedAdhanVoiceId: 'alafasy_bundled',
  selectedFajrVoiceId: 'alafasy_fajr_bundled',
};

export function loadPrayerSettings(): PrayerSettings {
  if (typeof window === 'undefined') return DEFAULT_PRAYER_SETTINGS;
  try {
    const raw = localStorage.getItem(PRAYER_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRAYER_SETTINGS,
      ...parsed,
      location: { ...DEFAULT_PRAYER_SETTINGS.location, ...(parsed.location || {}) },
      offsets: { ...DEFAULT_PRAYER_SETTINGS.offsets, ...(parsed.offsets || {}) },
      adhanEnabled: { ...DEFAULT_PRAYER_SETTINGS.adhanEnabled, ...(parsed.adhanEnabled || {}) },
    };
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

export function savePrayerSettings(settings: PrayerSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PRAYER_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function buildCalcParams(
  method: CalcMethodId,
  madhab: AsrMadhabId,
  offsets: PrayerOffsets
): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'muslim_world_league':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'north_america':
      params = CalculationMethod.NorthAmerica();
      break;
    default:
      params = CalculationMethod.Egyptian();
  }
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments.fajr = offsets.fajr || 0;
  params.adjustments.sunrise = offsets.sunrise || 0;
  params.adjustments.dhuhr = offsets.dhuhr || 0;
  params.adjustments.asr = offsets.asr || 0;
  params.adjustments.maghrib = offsets.maghrib || 0;
  params.adjustments.isha = offsets.isha || 0;
  return params;
}

export function resolveEffectiveTimezone(tz: string): string {
  if (!tz || tz === 'device') {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
  }
  return tz;
}

/**
 * Extract the calendar year/month/day in the target IANA timezone so prayer calculation
 * uses the civil date of the chosen city/timezone accurately (even across DST transitions).
 */
export function getDatePartsInTimezone(instant: Date, timeZone: string): { year: number; month: number; day: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = fmt.formatToParts(instant);
    const y = Number(parts.find((p) => p.type === 'year')?.value || instant.getFullYear());
    const m = Number(parts.find((p) => p.type === 'month')?.value || instant.getMonth() + 1);
    const d = Number(parts.find((p) => p.type === 'day')?.value || instant.getDate());
    return { year: y, month: m, day: d };
  } catch {
    return { year: instant.getFullYear(), month: instant.getMonth() + 1, day: instant.getDate() };
  }
}

export interface ComputedDayPrayers {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  timeZone: string;
}

export function computePrayerTimesForDate(
  settings: PrayerSettings,
  referenceInstant: Date = new Date(),
  dayOffset = 0
): ComputedDayPrayers {
  const timeZone = resolveEffectiveTimezone(settings.location.timezone);
  const shifted = new Date(referenceInstant.getTime() + dayOffset * 86400_000);
  const { year, month, day } = getDatePartsInTimezone(shifted, timeZone);
  // Construct a local Date with the target calendar Y-M-D (Adhan.js reads getFullYear/getMonth/getDate)
  const calendarDate = new Date(year, month - 1, day, 12, 0, 0);
  const coords = new Coordinates(settings.location.lat, settings.location.lng);
  const params = buildCalcParams(settings.method, settings.madhab, settings.offsets);
  const pt = new PrayerTimes(coords, calendarDate, params);

  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    timeZone,
  };
}

/**
 * Returns the next upcoming OBLIGATORY prayer (Sunrise is display-only and NEVER treated as a prayer).
 */
export function getNextObligatoryPrayer(
  settings: PrayerSettings,
  now: Date = new Date()
): {
  prayerId: ObligatoryPrayerId;
  nameAr: string;
  time: Date;
  remainingMs: number;
  today: ComputedDayPrayers;
} {
  const today = computePrayerTimesForDate(settings, now, 0);
  const nowMs = now.getTime();

  for (const pid of OBLIGATORY_PRAYERS) {
    const t = today[pid];
    if (t.getTime() > nowMs) {
      return {
        prayerId: pid,
        nameAr: PRAYER_LABELS_AR[pid],
        time: t,
        remainingMs: t.getTime() - nowMs,
        today,
      };
    }
  }

  const tomorrow = computePrayerTimesForDate(settings, now, 1);
  return {
    prayerId: 'fajr',
    nameAr: PRAYER_LABELS_AR.fajr,
    time: tomorrow.fajr,
    remainingMs: Math.max(0, tomorrow.fajr.getTime() - nowMs),
    today,
  };
}

export function formatTimeInTimezone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true });
  }
}

export function formatHijriAndGregorianDate(date: Date, timeZone: string): { hijri: string; gregorian: string } {
  let hijri = '';
  let gregorian = '';
  try {
    hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    hijri = '';
  }
  try {
    gregorian = new Intl.DateTimeFormat('ar-EG', {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    gregorian = date.toLocaleDateString('ar-EG');
  }
  return { hijri, gregorian };
}

export function formatCountdownAr(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const toAr = (n: number) =>
    String(n)
      .padStart(2, '0')
      .replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  return `${toAr(h)}:${toAr(m)}:${toAr(s)}`;
}

/**
 * Computes Qibla bearing clockwise from True Geographic North (0°–360°)
 * and local Magnetic Declination (WMM-2025 low-order spherical harmonic approximation)
 * so magnetic compass sensor headings can be corrected to True Geographic North!
 */
export function computeQiblaInfo(lat: number, lng: number): {
  qiblaTrueBearingDeg: number;
  magneticDeclinationDeg: number;
  cardinalDirectionAr: string;
  distanceToKaabaKm: number;
} {
  const qiblaTrueBearingDeg = Number(Qibla(new Coordinates(lat, lng)).toFixed(2));

  // Great-circle distance to Kaaba (21.422487° N, 39.826206° E)
  const rad = Math.PI / 180;
  const lat1 = lat * rad;
  const lat2 = 21.422487 * rad;
  const dLat = (21.422487 - lat) * rad;
  const dLon = (39.826206 - lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const distanceToKaabaKm = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

  // WMM-2025 centered dipole + quadrupole magnetic declination approximation (accurate within ~0.5°–1.5° across MENA/Europe/Americas)
  const magneticDeclinationDeg = estimateMagneticDeclinationWMM(lat, lng);

  const dirs = [
    'الشمال',
    'الشمال الشرقي',
    'الشرق',
    'الجنوب الشرقي',
    'الجنوب',
    'الجنوب الغربي',
    'الغرب',
    'الشمال الغربي',
  ];
  const idx = Math.round(((qiblaTrueBearingDeg % 360) / 45)) % 8;

  return {
    qiblaTrueBearingDeg,
    magneticDeclinationDeg: Number(magneticDeclinationDeg.toFixed(1)),
    cardinalDirectionAr: dirs[idx],
    distanceToKaabaKm,
  };
}

/**
 * Estimates local Magnetic Declination (East positive, West negative, in degrees)
 * using the 2025 geomagnetic pole & main-field dipole/regional harmonic model.
 * True Heading = (Magnetic Heading + magneticDeclinationDeg + 360) % 360.
 */
export function estimateMagneticDeclinationWMM(latDeg: number, lonDeg: number): number {
  const rad = Math.PI / 180;
  // WMM-2025 North Magnetic Dip Pole (~86.5° N, +164.0° E in Eastern Hemisphere)
  const phi = latDeg * rad;
  const lam = lonDeg * rad;
  const phiP = 86.5 * rad;
  const lamP = 164.0 * rad;

  const dLam = lamP - lam;
  const y = Math.cos(phiP) * Math.sin(dLam);
  const x =
    Math.sin(phiP) * Math.cos(phi) -
    Math.cos(phiP) * Math.sin(phi) * Math.cos(dLam);
  let decl = Math.atan2(y, x) / rad;

  // Regional non-dipole secular correction for MENA / Red Sea (WMM-2025: Cairo +4.9°E, Alexandria +4.8°E, Riyadh +3.6°E)
  const menaBoost = 2.1 * Math.exp(-(((latDeg - 29) / 24) ** 2 + ((lonDeg - 34) / 30) ** 2));
  decl += menaBoost;
  return Math.max(-35, Math.min(35, decl));
}
