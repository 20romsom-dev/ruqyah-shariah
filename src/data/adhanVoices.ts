import { Capacitor } from '@capacitor/core';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';

export interface AdhanPhraseCue {
  start: number;
  end: number;
  text: string;
}

export interface AdhanVoiceDefinition {
  id: string;
  nameAr: string;
  muezzinAr: string;
  styleAr: string;
  licenseLabel: string;
  licenseUrl: string;
  isBundled: boolean;
  isFajrWithTatsweeb: boolean;
  bundledAssetUrl?: string;
  remoteDownloadUrl?: string;
  fileSizeLabel: string;
  durationSec: number;
  phrases: AdhanPhraseCue[];
}

export const ADHAN_VOICES: AdhanVoiceDefinition[] = [
  {
    id: 'aaqib_bundled',
    nameAr: 'الأذان الحجازي الخاشع (مدمج — يعمل دون إنترنت)',
    muezzinAr: 'المؤذن عاقب عزيز (Aaqib Azeez)',
    styleAr: 'الأذان الكامل للصلوات الخمس',
    licenseLabel: 'CC BY-SA 4.0 — Wikimedia Commons',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    isBundled: true,
    isFajrWithTatsweeb: false,
    bundledAssetUrl: '/audio/adhans/adhan_default.mp3',
    fileSizeLabel: '١.٤ م.ب (مدمج)',
    durationSec: 86.5,
    phrases: [
      { start: 0.5, end: 5.4, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 6.0, end: 10.6, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 10.7, end: 18.5, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 19.0, end: 26.8, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 28.1, end: 36.4, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 36.5, end: 45.8, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 47.0, end: 52.6, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 53.5, end: 59.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 60.0, end: 64.6, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 65.5, end: 70.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 71.2, end: 76.8, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 77.4, end: 85.0, text: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'fajr_tatsweeb_bundled',
    nameAr: 'أذان الفجر بالتثويب «الصلاة خير من النوم» (مدمج)',
    muezzinAr: 'الأذان الفجري الفصيح (توليد صوتي مرخّص داخل التطبيق)',
    styleAr: 'مخصّص لصلاة الفجر مع التثويب الكامل',
    licenseLabel: 'مُنتَج أصلي مدمج بالتطبيق',
    licenseUrl: '#bundled-fajr',
    isBundled: true,
    isFajrWithTatsweeb: true,
    bundledAssetUrl: '/audio/adhans/adhan_fajr_default.mp3',
    fileSizeLabel: '٥٤٠ ك.ب (مدمج)',
    durationSec: 67.3,
    phrases: [
      { start: 0.0, end: 5.3, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 5.4, end: 10.79, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 10.89, end: 15.64, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 15.74, end: 20.49, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 20.59, end: 25.86, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 25.96, end: 31.34, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 31.44, end: 35.42, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 35.52, end: 39.49, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 39.59, end: 43.59, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 43.69, end: 47.89, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 47.99, end: 52.74, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 52.84, end: 57.69, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 57.79, end: 63.08, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 63.18, end: 67.2, text: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'sabah_fakhry_dl',
    nameAr: 'الأذان الشامي الحلبي الأصيل (قابل للتنزيل)',
    muezzinAr: 'الأستاذ صباح فخري — مقام الحجاز',
    styleAr: 'تلاوة مقامية شامية خاشعة',
    licenseLabel: 'Public Domain — Wikimedia Commons',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer_by_Sabah_Fakhry.mp3',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/27/Call_to_prayer_by_Sabah_Fakhry.mp3',
    fileSizeLabel: '٢.٥ م.ب',
    durationSec: 158.2,
    phrases: [
      { start: 2.5, end: 13.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 17.3, end: 28.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 32.8, end: 40.2, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 44.2, end: 51.6, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 56.0, end: 63.7, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 67.9, end: 79.6, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 85.2, end: 91.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 95.0, end: 107.4, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 112.9, end: 119.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 123.5, end: 133.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 136.6, end: 147.9, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 150.5, end: 157.5, text: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'beautiful_cc0_dl',
    nameAr: 'الأذان الندِيّ الصافي (قابل للتنزيل)',
    muezzinAr: 'تسجيل وقفي عام (Adam-synagda)',
    styleAr: 'أذان هادئ بنبرة مسجديّة',
    licenseLabel: 'CC0 1.0 Public Domain — Wikimedia Commons',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg',
    fileSizeLabel: '١.٢ م.ب',
    durationSec: 154.0,
    phrases: [
      { start: 0.8, end: 16.9, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 18.0, end: 30.8, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 31.6, end: 43.1, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 43.7, end: 57.2, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 57.8, end: 69.8, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 70.4, end: 82.2, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 82.8, end: 95.8, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 96.6, end: 108.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 109.2, end: 118.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 118.8, end: 127.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 127.6, end: 142.8, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 143.4, end: 153.2, text: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'andrewler_dua_dl',
    nameAr: 'الأذان المسجدي مع دعاء الوسيلة عقبه (قابل للتنزيل)',
    muezzinAr: 'تسجيل المؤذن (Andrewler)',
    styleAr: 'الأذان متبوعاً بدعاء «اللهم رب هذه الدعوة التامة»',
    licenseLabel: 'CC BY-SA 4.0 — Wikimedia Commons',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:Azan.ogg',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/86/Azan.ogg',
    fileSizeLabel: '١.٥ م.ب',
    durationSec: 183.5,
    phrases: [
      { start: 0.8, end: 18.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 19.5, end: 32.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 33.1, end: 44.2, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 44.7, end: 60.2, text: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ' },
      { start: 60.7, end: 72.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 73.0, end: 85.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 85.6, end: 95.6, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 96.1, end: 106.2, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 106.8, end: 116.6, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 117.4, end: 127.6, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 128.3, end: 143.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 143.6, end: 156.5, text: 'لَا إِلَٰهَ إِلَّا اللَّهُ' },
      {
        start: 158.5,
        end: 183.4,
        text: 'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ، آتِ سَيِّدَنَا مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
      },
    ],
  },
];

const DOWNLOADED_ADHAN_META_KEY = 'ruqyah_downloaded_adhans_v1';
const CACHE_BUCKET = 'ruqyah-adhan-voices-v1';

export function getAdhanVoiceById(id: string): AdhanVoiceDefinition {
  return ADHAN_VOICES.find((v) => v.id === id) || ADHAN_VOICES[0];
}

export function getDownloadedAdhanIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DOWNLOADED_ADHAN_META_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markAdhanDownloaded(id: string, downloaded: boolean) {
  const cur = new Set(getDownloadedAdhanIds());
  if (downloaded) cur.add(id);
  else cur.delete(id);
  localStorage.setItem(DOWNLOADED_ADHAN_META_KEY, JSON.stringify([...cur]));
}

function fileExtensionForUrl(url: string): string {
  return url.toLowerCase().endsWith('.ogg') || url.toLowerCase().endsWith('.oga') ? 'ogg' : 'mp3';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Downloads an additional Adhan recording on demand and persists it BOTH in
 * native Capacitor `Directory.Data` (`adhans/<id>.<ext>`) so native Android background Service
 * can play it after reboot in Airplane Mode, AND in browser `CacheStorage` for Web/PWA.
 */
export async function downloadAdhanVoice(voice: AdhanVoiceDefinition): Promise<string> {
  if (voice.isBundled || !voice.remoteDownloadUrl) {
    return voice.bundledAssetUrl || '/audio/adhans/adhan_default.mp3';
  }

  const resp = await fetch(voice.remoteDownloadUrl);
  if (!resp.ok) {
    throw new Error(`تعذّر تنزيل صوت الأذان (${resp.status})`);
  }
  const blob = await resp.blob();
  const buf = await blob.arrayBuffer();
  const ext = fileExtensionForUrl(voice.remoteDownloadUrl);
  const relPath = `adhans/${voice.id}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    const b64 = arrayBufferToBase64(buf);
    await RuqyahWorshipBridge.saveAdhanFile(relPath, b64);
  }

  if (typeof caches !== 'undefined') {
    const cache = await caches.open(CACHE_BUCKET);
    await cache.put(
      `/__offline_adhan__/${voice.id}.${ext}`,
      new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mpeg' } })
    );
  }

  markAdhanDownloaded(voice.id, true);
  return resolvePlayableAdhanUrl(voice);
}

export async function deleteDownloadedAdhanVoice(voice: AdhanVoiceDefinition): Promise<void> {
  if (voice.isBundled || !voice.remoteDownloadUrl) return;
  const ext = fileExtensionForUrl(voice.remoteDownloadUrl);
  const relPath = `adhans/${voice.id}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    try {
      await RuqyahWorshipBridge.deleteAdhanFile(relPath);
    } catch {
      // ignore if already missing
    }
  }
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_BUCKET);
      await cache.delete(`/__offline_adhan__/${voice.id}.${ext}`);
    } catch {
      // ignore
    }
  }
  markAdhanDownloaded(voice.id, false);
}

/**
 * Resolves a local offline playable URL for the WebView <audio> element,
 * AND returns the native filesystem relative path when running on Android.
 */
export async function resolvePlayableAdhanUrl(voice: AdhanVoiceDefinition): Promise<string> {
  if (voice.isBundled && voice.bundledAssetUrl) {
    return voice.bundledAssetUrl;
  }
  if (!voice.remoteDownloadUrl) {
    return '/audio/adhans/adhan_default.mp3';
  }
  const ext = fileExtensionForUrl(voice.remoteDownloadUrl);
  const relPath = `adhans/${voice.id}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    try {
      const fileUri = await RuqyahWorshipBridge.getAdhanFileUri(relPath);
      if (fileUri) return Capacitor.convertFileSrc(fileUri);
      return '/audio/adhans/adhan_default.mp3';
    } catch {
      return '/audio/adhans/adhan_default.mp3';
    }
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_BUCKET);
      const match = await cache.match(`/__offline_adhan__/${voice.id}.${ext}`);
      if (match) {
        const blob = await match.blob();
        return URL.createObjectURL(blob);
      }
    } catch {
      // ignore
    }
  }

  return '/audio/adhans/adhan_default.mp3';
}

export function resolveNativeAdhanAssetSpec(voice: AdhanVoiceDefinition): {
  sourceType: 'asset' | 'data_file';
  path: string;
} {
  if (voice.isBundled && voice.bundledAssetUrl) {
    // Capacitor bundles `public/...` under `public/...` inside Android assets
    return {
      sourceType: 'asset',
      path: `public${voice.bundledAssetUrl}`,
    };
  }
  if (voice.remoteDownloadUrl && getDownloadedAdhanIds().includes(voice.id)) {
    const ext = fileExtensionForUrl(voice.remoteDownloadUrl);
    return {
      sourceType: 'data_file',
      path: `adhans/${voice.id}.${ext}`,
    };
  }
  return {
    sourceType: 'asset',
    path: 'public/audio/adhans/adhan_default.mp3',
  };
}

export function findActiveAdhanPhrase(
  voice: AdhanVoiceDefinition,
  currentSec: number
): { index: number; phrase: AdhanPhraseCue } | null {
  for (let i = 0; i < voice.phrases.length; i++) {
    const p = voice.phrases[i];
    if (currentSec >= p.start && currentSec <= p.end + 0.35) {
      return { index: i, phrase: p };
    }
  }
  // If between two phrases, return the most recent started phrase
  for (let i = voice.phrases.length - 1; i >= 0; i--) {
    if (currentSec >= voice.phrases[i].start) {
      return { index: i, phrase: voice.phrases[i] };
    }
  }
  return voice.phrases[0] ? { index: 0, phrase: voice.phrases[0] } : null;
}
