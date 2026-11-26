export type SalawatScheduleMode = 'daily_count' | 'interval_minutes';

export interface SalawatReminderSettings {
  enabled: boolean;
  mode: SalawatScheduleMode;
  dailyCount: number; // e.g., 5, 10, 15, 24
  intervalMinutes: number; // e.g., 15, 30, 60, 120
  windowStartHHMM: string; // e.g., "08:00"
  windowEndHHMM: string; // e.g., "22:00"
  audioChoice: 'alafasy_pending_license' | 'bundled_licensed_voice';
}

export const SALAWAT_SETTINGS_KEY = 'ruqyah_salawat_settings_v1';

export const ALAFASY_LICENSE_STATUS = {
  requestedReciter: 'الشيخ مشاري راشد العفاسي',
  status: 'missing_licensed_asset' as const,
  bundledFallbackUrl: '/audio/salawat_reminder_fallback.mp3',
  expectedLicensedAssetPath: 'public/audio/salawat_alafasy_licensed.mp3',
  noticeAr:
    'تنبيه ترخيصي صريح: تسجيلات الشيخ مشاري راشد العفاسي لصيغة «الصلاة على النبي ﷺ» محمية بحقوق النشر ولم يتوفر لها ترخيص توزيع مفتوح أو إذن كتابي مرفق؛ لذا أُدرج هذا الأصل ضمن قائمة الأصول الناقصة للتسليم حتى يُرفق ملف مرخّص رسميًا، مع توفير صوت تذكير بديل مرخّص مدمج يعمل دون إنترنت للمعاينة والتشغيل.',
};

export const DEFAULT_SALAWAT_SETTINGS: SalawatReminderSettings = {
  enabled: false,
  mode: 'interval_minutes',
  dailyCount: 8,
  intervalMinutes: 60,
  windowStartHHMM: '08:00',
  windowEndHHMM: '22:00',
  audioChoice: 'bundled_licensed_voice',
};

export function loadSalawatSettings(): SalawatReminderSettings {
  if (typeof window === 'undefined') return DEFAULT_SALAWAT_SETTINGS;
  try {
    const raw = localStorage.getItem(SALAWAT_SETTINGS_KEY);
    if (!raw) return DEFAULT_SALAWAT_SETTINGS;
    return { ...DEFAULT_SALAWAT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SALAWAT_SETTINGS;
  }
}

export function saveSalawatSettings(s: SalawatReminderSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SALAWAT_SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

function parseHHMM(hhmm: string): { h: number; m: number } {
  const [hs, ms] = (hhmm || '08:00').split(':');
  const h = Math.max(0, Math.min(23, Number(hs) || 0));
  const m = Math.max(0, Math.min(59, Number(ms) || 0));
  return { h, m };
}

/**
 * Computes upcoming Salawat reminder timestamps over the next `horizonDays` days,
 * honoring start/end daily hours AND suppressing any reminder within ±4 minutes of a scheduled Adhan
 * so Adhan always takes strict priority if they coincide!
 */
export function computeSalawatSchedule(
  settings: SalawatReminderSettings,
  adhanTimestampsMs: number[],
  now: Date = new Date(),
  horizonDays = 2
): {
  nextOccurrence: Date | null;
  todaySlots: Date[];
  upcomingTriggers: Date[];
  skippedForAdhanConflict: Date[];
} {
  const { h: sh, m: sm } = parseHHMM(settings.windowStartHHMM);
  const { h: eh, m: em } = parseHHMM(settings.windowEndHHMM);
  const startMins = sh * 60 + sm;
  let endMins = eh * 60 + em;
  if (endMins <= startMins) {
    endMins = Math.min(23 * 60 + 59, startMins + 60);
  }
  const spanMins = Math.max(15, endMins - startMins);

  const offsetsInDayMins: number[] = [];
  if (settings.mode === 'daily_count') {
    const count = Math.max(1, Math.min(48, Math.round(settings.dailyCount || 1)));
    if (count === 1) {
      offsetsInDayMins.push(startMins);
    } else {
      const step = spanMins / (count - 1);
      for (let i = 0; i < count; i++) {
        offsetsInDayMins.push(Math.round(startMins + i * step));
      }
    }
  } else {
    const step = Math.max(5, Math.min(720, Math.round(settings.intervalMinutes || 60)));
    for (let m = startMins; m <= endMins; m += step) {
      offsetsInDayMins.push(m);
    }
  }

  const ADHAN_PRIORITY_GUARD_MS = 4 * 60 * 1000; // ±4 min guard around Adhan
  const nowMs = now.getTime();
  const todaySlots: Date[] = [];
  const upcomingTriggers: Date[] = [];
  const skippedForAdhanConflict: Date[] = [];

  for (let d = 0; d < horizonDays; d++) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 0, 0, 0, 0);
    for (const dayMin of offsetsInDayMins) {
      const slot = new Date(base.getTime() + dayMin * 60_000);
      if (d === 0) todaySlots.push(slot);

      const tMs = slot.getTime();
      if (tMs <= nowMs + 2000) continue;

      const conflictsWithAdhan = adhanTimestampsMs.some(
        (adMs) => Math.abs(adMs - tMs) <= ADHAN_PRIORITY_GUARD_MS
      );
      if (conflictsWithAdhan) {
        skippedForAdhanConflict.push(slot);
        continue;
      }
      upcomingTriggers.push(slot);
    }
  }

  return {
    nextOccurrence: upcomingTriggers[0] || null,
    todaySlots,
    upcomingTriggers: upcomingTriggers.slice(0, 36),
    skippedForAdhanConflict,
  };
}
