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

function buildProportionalAdhanPhrases(totalDur: number, isFajr = false): AdhanPhraseCue[] {
  const lines = isFajr
    ? [
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
        'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
        'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
        'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
        'حَيَّ عَلَى الصَّلَاةِ',
        'حَيَّ عَلَى الصَّلَاةِ',
        'حَيَّ عَلَى الْفَلَاحِ',
        'حَيَّ عَلَى الْفَلَاحِ',
        'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ',
        'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ',
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'لَا إِلَهَ إِلَّا اللَّهُ',
      ]
    : [
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
        'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
        'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
        'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
        'حَيَّ عَلَى الصَّلَاةِ',
        'حَيَّ عَلَى الصَّلَاةِ',
        'حَيَّ عَلَى الْفَلَاحِ',
        'حَيَّ عَلَى الْفَلَاحِ',
        'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ',
        'لَا إِلَهَ إِلَّا اللَّهُ',
      ];
  const step = totalDur / lines.length;
  return lines.map((text, idx) => ({
    start: Number((idx * step).toFixed(1)),
    end: Number(((idx + 1) * step - 0.2).toFixed(1)),
    text,
  }));
}

export const ADHAN_VOICES: AdhanVoiceDefinition[] = [
  {
    id: 'alafasy_bundled',
    nameAr: 'أذان الشيخ مشاري راشد العفاسي (مدمج — يعمل في الخلفية بدون إنترنت)',
    muezzinAr: 'فضيلة الشيخ مشاري راشد العفاسي',
    styleAr: 'الأذان الكامل للصلوات الخمس بصوت نقي خاشع',
    licenseLabel: 'تسجيل صوتي بشري أصلي — مدمج بالتطبيق',
    licenseUrl: 'https://aladhan.com/download-adhans',
    isBundled: true,
    isFajrWithTatsweeb: false,
    bundledAssetUrl: '/audio/adhans/adhan_alafasy.mp3',
    fileSizeLabel: '١.٣ م.ب (مدمج)',
    durationSec: 215.2,
    phrases: [
      { start: 0.5, end: 18.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 18.5, end: 36.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 37.0, end: 56.0, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 57.0, end: 76.0, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 77.0, end: 97.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 98.0, end: 118.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 119.0, end: 136.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 137.0, end: 154.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 155.0, end: 171.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 172.0, end: 188.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 189.0, end: 202.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 203.0, end: 215.0, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'alafasy_fajr_bundled',
    nameAr: 'أذان الفجر — الشيخ مشاري راشد العفاسي بالتثويب «الصلاة خير من النوم» (مدمج)',
    muezzinAr: 'فضيلة الشيخ مشاري راشد العفاسي — أذان الفجر',
    styleAr: 'مخصّص لصلاة الفجر بصوت بشري خاشع مع التثويب الكامل',
    licenseLabel: 'تسجيل صوتي بشري أصلي — مدمج بالتطبيق',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: true,
    isFajrWithTatsweeb: true,
    bundledAssetUrl: '/audio/adhans/adhan_alafasy_fajr.mp3',
    fileSizeLabel: '١.٢ م.ب (مدمج)',
    durationSec: 187.4,
    phrases: [
      { start: 0.5, end: 13.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 14.0, end: 27.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 28.0, end: 42.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 43.0, end: 57.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 58.0, end: 73.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 74.0, end: 90.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 91.0, end: 104.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 105.0, end: 118.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 119.0, end: 132.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 132.5, end: 145.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 146.0, end: 158.0, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 158.5, end: 170.5, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 171.0, end: 180.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 180.5, end: 187.2, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'husary_bundled',
    nameAr: 'أذان القاهرة — الشيخ محمود خليل الحصري (مدمج — بدون إنترنت)',
    muezzinAr: 'فضيلة الشيخ محمود خليل الحصري رحمه الله',
    styleAr: 'الأذان المصري الأصيل بصوت شيخ عموم المقارئ المصرية',
    licenseLabel: 'تسجيل تراثي إذاعي أصلي — مدمج بالتطبيق',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: true,
    isFajrWithTatsweeb: false,
    bundledAssetUrl: '/audio/adhans/adhan_husary.mp3',
    fileSizeLabel: '٨٠٠ ك.ب (مدمج)',
    durationSec: 127.5,
    phrases: [
      { start: 0.5, end: 10.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 11.0, end: 21.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 22.0, end: 33.0, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 33.5, end: 44.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 45.0, end: 57.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 57.5, end: 69.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 70.0, end: 80.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 81.0, end: 91.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 92.0, end: 101.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 102.0, end: 111.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 112.0, end: 120.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 120.5, end: 127.3, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'banna_bundled',
    nameAr: 'أذان القاهرة — الشيخ محمود علي البنا (مدمج — بدون إنترنت)',
    muezzinAr: 'فضيلة الشيخ محمود علي البنا رحمه الله',
    styleAr: 'الأذان المصري الخاشع بأداء إذاعة القرآن الكريم',
    licenseLabel: 'تسجيل تراثي إذاعي أصلي — مدمج بالتطبيق',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: true,
    isFajrWithTatsweeb: false,
    bundledAssetUrl: '/audio/adhans/adhan_banna.mp3',
    fileSizeLabel: '٩٥٠ ك.ب (مدمج)',
    durationSec: 153.2,
    phrases: [
      { start: 0.5, end: 12.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 13.0, end: 25.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 26.0, end: 39.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 40.0, end: 53.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 54.0, end: 68.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 69.0, end: 83.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 84.0, end: 96.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 97.0, end: 109.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 110.0, end: 121.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 122.0, end: 134.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 134.5, end: 144.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 145.0, end: 153.0, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
    ],
  },
  {
    id: 'abdulbasit_dl',
    nameAr: 'أذان الشيخ عبد الباسط عبد الصمد (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'فضيلة الشيخ عبد الباسط عبد الصمد رحمه الله',
    styleAr: 'الأذان الخاشع المهيب بصوت الحنجرة الذهبية',
    licenseLabel: 'تسجيل إذاعي تراثي — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/017-_-.mp3',
    fileSizeLabel: '١.٩ م.ب',
    durationSec: 235.0,
    phrases: buildProportionalAdhanPhrases(235.0),
  },
  {
    id: 'haram_makki_dl',
    nameAr: 'أذان الحرم المكي الشريف — مكة المكرمة (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'مؤذن المسجد الحرام — مكة المكرمة',
    styleAr: 'الأذان الحجازي المهيب من رحاب الكعبة المشرفة',
    licenseLabel: 'تسجيل المسجد الحرام — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/019--1.mp3',
    fileSizeLabel: '١.٨ م.ب',
    durationSec: 210.0,
    phrases: buildProportionalAdhanPhrases(210.0),
  },
  {
    id: 'haram_madani_dl',
    nameAr: 'أذان المسجد النبوي الشريف — المدينة المنورة (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'مؤذن المسجد النبوي الشريف',
    styleAr: 'الأذان المدني الروحاني من الروضة الشريفة',
    licenseLabel: 'تسجيل المسجد النبوي — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/018-.mp3',
    fileSizeLabel: '١.٧ م.ب',
    durationSec: 198.0,
    phrases: buildProportionalAdhanPhrases(198.0),
  },
  {
    id: 'nuaina_dl',
    nameAr: 'أذان الشيخ أحمد نعينع — القاهرة (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'فضيلة القارئ الطبيب الشيخ أحمد نعينع',
    styleAr: 'أداء مصري نديّ خاشع من إذاعة القرآن الكريم',
    licenseLabel: 'تسجيل إذاعي أصلي — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/040--.mp3',
    fileSizeLabel: '١.٦ م.ب',
    durationSec: 185.0,
    phrases: buildProportionalAdhanPhrases(185.0),
  },
  {
    id: 'rifaat_dl',
    nameAr: 'أذان الشيخ محمد رفعت النادر (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'فضيلة الشيخ محمد رفعت رحمه الله — قيثارة السماء',
    styleAr: 'تسجيل تراثي نادر مفعم بالخشوع والروحانية',
    licenseLabel: 'تسجيل تراثي نادر — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/042--.mp3',
    fileSizeLabel: '١.٤ م.ب',
    durationSec: 170.0,
    phrases: buildProportionalAdhanPhrases(170.0),
  },
  {
    id: 'aqsa_dl',
    nameAr: 'أذان المسجد الأقصى المبارك — القدس (قابل للتنزيل والعمل أوفلاين)',
    muezzinAr: 'مؤذن المسجد الأقصى المبارك',
    styleAr: 'الأذان المقدسي المبارك من أولى القبلتين',
    licenseLabel: 'تسجيل المسجد الأقصى — يُحفظ أوفلاين بعد التنزيل',
    licenseUrl: 'https://archive.org/details/AdhaN_M_up-by-muslem',
    isBundled: false,
    isFajrWithTatsweeb: false,
    remoteDownloadUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/045--.mp3',
    fileSizeLabel: '١.٥ م.ب',
    durationSec: 176.0,
    phrases: buildProportionalAdhanPhrases(176.0),
  },
  {
    id: 'sabah_fakhry_dl',
    nameAr: 'الأذان الشامي الحلبي الأصيل (قابل للتنزيل والعمل أوفلاين)',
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
      { start: 32.8, end: 40.2, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 44.2, end: 51.6, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 56.0, end: 63.7, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 67.9, end: 79.6, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 85.2, end: 91.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 95.0, end: 107.4, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 112.9, end: 119.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 123.5, end: 133.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 136.6, end: 147.9, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 150.5, end: 157.5, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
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
    return voice.bundledAssetUrl || '/audio/adhans/adhan_alafasy.mp3';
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
 * or falls back to streaming remoteDownloadUrl if online before download,
 * or bundled Alafasy if offline!
 */
export async function resolvePlayableAdhanUrl(voice: AdhanVoiceDefinition): Promise<string> {
  if (voice.isBundled && voice.bundledAssetUrl) {
    return voice.bundledAssetUrl;
  }
  if (!voice.remoteDownloadUrl) {
    return '/audio/adhans/adhan_alafasy.mp3';
  }
  const ext = fileExtensionForUrl(voice.remoteDownloadUrl);
  const relPath = `adhans/${voice.id}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    try {
      const fileUri = await RuqyahWorshipBridge.getAdhanFileUri(relPath);
      if (fileUri) return Capacitor.convertFileSrc(fileUri);
    } catch {
      // ignore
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

  // If online and user tapped preview before downloading, stream directly; otherwise fallback to bundled Alafasy
  if (typeof navigator !== 'undefined' && navigator.onLine && voice.remoteDownloadUrl) {
    return voice.remoteDownloadUrl;
  }

  return '/audio/adhans/adhan_alafasy.mp3';
}

export function resolveNativeAdhanAssetSpec(voice: AdhanVoiceDefinition): {
  sourceType: 'asset' | 'data_file';
  path: string;
} {
  if (voice.isBundled && voice.bundledAssetUrl) {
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
    path: 'public/audio/adhans/adhan_alafasy.mp3',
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
  for (let i = voice.phrases.length - 1; i >= 0; i--) {
    if (currentSec >= voice.phrases[i].start) {
      return { index: i, phrase: voice.phrases[i] };
    }
  }
  return voice.phrases[0] ? { index: 0, phrase: voice.phrases[0] } : null;
}
