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
      { start: 0.3, end: 5.8, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 6.0, end: 23.2, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 24.0, end: 39.0, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 39.4, end: 57.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 58.5, end: 68.7, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 69.2, end: 92.0, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 92.8, end: 102.8, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 103.1, end: 127.8, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 129.0, end: 140.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 140.8, end: 164.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 164.6, end: 169.6, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 169.8, end: 184.6, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 185.1, end: 194.0, text: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ' },
      { start: 194.4, end: 200.4, text: 'آتِ مُحَمَّداً الْوَسِيلَةَ وَالْفَضِيلَةَ' },
      { start: 200.7, end: 214.5, text: 'وَابْعَثْهُ مَقَاماً مَحْمُوداً الَّذِي وَعَدْتَهُ' },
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
      { start: 0.2, end: 4.8, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 5.3, end: 19.2, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 20.0, end: 34.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 34.8, end: 50.2, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 51.0, end: 66.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 67.0, end: 79.8, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 80.5, end: 93.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 93.4, end: 104.4, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 104.8, end: 115.6, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 116.0, end: 128.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 128.4, end: 140.0, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 140.5, end: 156.4, text: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ' },
      { start: 156.9, end: 169.4, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 169.6, end: 186.5, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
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
      { start: 0.5, end: 5.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 8.2, end: 13.5, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 14.6, end: 24.8, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 26.5, end: 35.5, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 37.0, end: 47.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 49.5, end: 61.5, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 64.0, end: 71.2, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 72.4, end: 88.5, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 90.2, end: 98.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 99.1, end: 113.0, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 114.5, end: 119.2, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 119.6, end: 127.2, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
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
      { start: 0.5, end: 11.2, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 11.8, end: 25.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 25.8, end: 39.6, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 40.2, end: 53.2, text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ' },
      { start: 53.8, end: 67.4, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 67.9, end: 79.4, text: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ' },
      { start: 79.8, end: 96.9, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 97.3, end: 110.0, text: 'حَيَّ عَلَى الصَّلَاةِ' },
      { start: 110.6, end: 120.5, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 120.8, end: 131.2, text: 'حَيَّ عَلَى الْفَلَاحِ' },
      { start: 131.7, end: 142.0, text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ' },
      { start: 142.6, end: 152.8, text: 'لَا إِلَهَ إِلَّا اللَّهُ' },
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
