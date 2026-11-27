import {
  BOOK_BLOCKS as MAS_ASHIQ_BLOCKS,
  CHAPTERS_META as MAS_ASHIQ_CHAPTERS,
  type BookBlock,
  type ChapterMeta,
} from './bookContent';
import {
  RUQYAH_SHARIAH_BLOCKS,
  RUQYAH_SHARIAH_CHAPTERS,
} from './ruqyahShariahBook';
import {
  MORNING_ADHKAR_BLOCKS,
  MORNING_ADHKAR_CHAPTERS,
  EVENING_ADHKAR_BLOCKS,
  EVENING_ADHKAR_CHAPTERS,
} from './adhkarBooks';
import { GHAREEB_MOSULI_BLOCKS, GHAREEB_MOSULI_CHAPTERS } from './ghareebMosuliBook';
import { HIZB_NAWAWI_BLOCKS, HIZB_NAWAWI_CHAPTERS } from './hizbNawawiBook';
import { NAWAWI_40_BLOCKS, NAWAWI_40_CHAPTERS } from './nawawi40Book';
import { RUQYAH_SAKINAH_BLOCKS, RUQYAH_SAKINAH_CHAPTERS } from './ruqyahSakinahBook';
import {
  PRAYER_ADHKAR_BLOCKS,
  PRAYER_ADHKAR_CHAPTERS,
  SLEEP_ADHKAR_BLOCKS,
  SLEEP_ADHKAR_CHAPTERS,
} from './prayerSleepAdhkarBooks';

export type LibraryBookId =
  | 'mas-ashiq'
  | 'ruqyah-shariah'
  | 'adhkar-morning'
  | 'adhkar-evening'
  | 'adhkar-prayer'
  | 'adhkar-sleep'
  | 'ghareeb-mosuli'
  | 'hizb-nawawi'
  | 'nawawi-40'
  | 'ruqyah-sakinah';

export interface LibraryBookDefinition {
  id: LibraryBookId;
  cardTitle: string;
  cardBadge: string;
  cardSubtitle: string;
  iconImage: string;
  coverImage: string;
  backCoverImage: string;
  coverKicker: string;
  coverMainTitle: string;
  coverSubtitle: string;
  runningTitle: string;
  chapters: ChapterMeta[];
  blocks: BookBlock[];
}

export const LIBRARY_BOOKS: LibraryBookDefinition[] = [
  {
    id: 'mas-ashiq',
    cardTitle: 'رُقْيَةُ المَسِّ العَاشِقِ',
    cardBadge: 'السِّفْرُ الكَامِلُ • ٨ أَبْوَابٍ',
    cardSubtitle:
      'الكتاب الكامل المجمّع بالسور القرآنية الكاملة والعهود وأدعية فكّ السلاسل والرهائن ومنهج الماء والزيوت',
    iconImage: '/art/icon-mas-ashiq.webp',
    coverImage: '/art/front-cover.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ سِفْرُ التَّحْصِينِ وَالعِلَاجِ الكَامِلُ ✦',
    coverMainTitle: 'رُقْيَةُ المَسِّ العَاشِقِ',
    coverSubtitle:
      'الشِّفَاءُ وَالحِصْنُ المَنِيعُ — الموسوعة التفاعلية بالسور الكاملة والأدعية المنطوقة المتزامنة',
    runningTitle: 'رُقْيَةُ المَسِّ العَاشِقِ',
    chapters: MAS_ASHIQ_CHAPTERS,
    blocks: MAS_ASHIQ_BLOCKS,
  },
  {
    id: 'ruqyah-shariah',
    cardTitle: 'الرُّقْيَةُ الشَّرْعِيَّةُ الجَامِعَةُ',
    cardBadge: 'مِنَ الكِتَابِ وَالسُّنَّةِ + دُعَاءُ العَلِيَّةِ القَادِرِيَّةِ • ٥ أَبْوَابٍ',
    cardSubtitle:
      'الرقية الشرعية الشاملة متصلةً بدعاء العلية القادرية والتحصين بالأسماء الحسنى والصلاة الطبية بتلاوة متزامنة',
    iconImage: '/art/icon-ruqyah-shariah.webp',
    coverImage: '/art/cover-ruqyah-shariah.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ مِنَ القُرْآنِ الكَرِيمِ وَالسُّنَّةِ النَّبَوِيَّةِ ✦',
    coverMainTitle: 'الرُّقْيَةُ الشَّرْعِيَّةُ',
    coverSubtitle:
      'الرقية الشرعية الشاملة لعلاج السحر والعين والحسد والأمراض بتلاوة القراء والنطق الفصيح المتزامن',
    runningTitle: 'الرُّقْيَةُ الشَّرْعِيَّةُ الجَامِعَةُ',
    chapters: RUQYAH_SHARIAH_CHAPTERS,
    blocks: RUQYAH_SHARIAH_BLOCKS,
  },
  {
    id: 'adhkar-morning',
    cardTitle: 'أَذْكَارُ الصَّبَاحِ',
    cardBadge: 'حِصْنُ الإِشْرَاقِ • ٣ أَبْوَابٍ',
    cardSubtitle:
      'آية الكرسي والمعوذات وسيد الاستغفار وأدعية الإصباح والتسبيحات المئوية مع العدادات والصوت المتزامن',
    iconImage: '/art/icon-adhkar-morning.webp',
    coverImage: '/art/cover-morning.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ حِصْنُ المُسْلِمِ فِي البُكُورِ وَالإِشْرَاقِ ✦',
    coverMainTitle: 'أَذْكَارُ الصَّبَاحِ',
    coverSubtitle:
      'الورد الصباحي الكامل من القرآن وصحيح السنة النبوية مع التسطير الصوتي المتزامن والعدادات',
    runningTitle: 'أَذْكَارُ الصَّبَاحِ',
    chapters: MORNING_ADHKAR_CHAPTERS,
    blocks: MORNING_ADHKAR_BLOCKS,
  },
  {
    id: 'adhkar-evening',
    cardTitle: 'أَذْكَارُ المَسَاءِ',
    cardBadge: 'حِصْنُ الأَصِيلِ وَاللَّيْلِ • ٣ أَبْوَابٍ',
    cardSubtitle:
      'آية الكرسي وخواتيم البقرة والمعوذات وأذكار الإمساء وحرز الكلمات التامات بصوت متزامن وتقليب تفاعلي',
    iconImage: '/art/icon-adhkar-evening.webp',
    coverImage: '/art/cover-evening.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ حِصْنُ المُسْلِمِ فِي الأَصِيلِ وَاللَّيْلِ ✦',
    coverMainTitle: 'أَذْكَارُ المَسَاءِ',
    coverSubtitle:
      'الورد المسائي الكامل للحفظ والسكينة والأمان حتى الصباح بالتلاوة المتزامنة والعدادات',
    runningTitle: 'أَذْكَارُ المَسَاءِ',
    chapters: EVENING_ADHKAR_CHAPTERS,
    blocks: EVENING_ADHKAR_BLOCKS,
  },
  {
    id: 'ghareeb-mosuli',
    cardTitle: 'رُقْيَةُ الغَرِيبِ المَوْصِلِيِّ',
    cardBadge: 'بِصَوْتِ الشَّيْخِ الأَصْلِيِّ • ٦٠ دَقِيقَةً',
    cardSubtitle:
      'رقية المس العاشق كاملة بصوت الشيخ الغريب الموصلي مفرّغةً نصاً بنفس التوقيت: اقرأها صامتاً أو استمع إليها مع تمييز الكلام وتقليب الصفحات تلقائياً',
    iconImage: '/art/icon-ghareeb-mosuli.webp',
    coverImage: '/art/cover-ghareeb-mosuli.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ بِصَوْتِ الشَّيْخِ الغَرِيبِ المَوْصِلِيِّ ✦',
    coverMainTitle: 'رُقْيَةُ الغَرِيبِ المَوْصِلِيِّ',
    coverSubtitle:
      'رقية المس العاشق وتفجير العقد والحصون — التسجيل الأصلي كاملاً مع النص المتزامن',
    runningTitle: 'رُقْيَةُ الغَرِيبِ المَوْصِلِيِّ',
    chapters: GHAREEB_MOSULI_CHAPTERS,
    blocks: GHAREEB_MOSULI_BLOCKS,
  },
  {
    id: 'hizb-nawawi',
    cardTitle: 'الحِزْبُ النَّوَوِيُّ',
    cardBadge: 'حِرْزُ الإِمَامِ النَّوَوِيِّ • ٤ أَبْوَابٍ مُصَوَّرَةٍ + TTS',
    cardSubtitle:
      'الورد والحرز المشهور للإمام يحيى بن شرف النووي للتحصين والأمان، منسقاً بلوحات فنية ونطق صوتي متقدم (TTS) قابل للتشغيل أو الإيقاف',
    iconImage: '/art/icon-hizb-nawawi.webp',
    coverImage: '/art/cover-hizb-nawawi.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ حِرْزُ وَوِرْدُ الإِمَامِ يَحْيَى بْنِ شَرَفٍ النَّوَوِيِّ ✦',
    coverMainTitle: 'الحِزْبُ النَّوَوِيُّ',
    coverSubtitle:
      'خزائن بسم الله والتحصين الجامع للنفس والأهل والدين بالنطق الفصيح المتزامن والعدادات',
    runningTitle: 'الحِزْبُ النَّوَوِيُّ',
    chapters: HIZB_NAWAWI_CHAPTERS,
    blocks: HIZB_NAWAWI_BLOCKS,
  },
  {
    id: 'nawawi-40',
    cardTitle: 'الأَحَادِيثُ الأَرْبَعُونَ النَّوَوِيَّةُ',
    cardBadge: '٤٢ حَدِيثاً صَحِيحاً • ٧ أَبْوَابٍ مُصَوَّرَةٍ + TTS',
    cardSubtitle:
      'متن الأربعين النووية وتتمتها (٤٢ حديثاً من جوامع الكلم) مع التخريج وفقه كل حديث، مزدانةً بالرسوم الإسلامية والنطق الصوتي المتقدم (TTS)',
    iconImage: '/art/icon-nawawi-40.webp',
    coverImage: '/art/cover-nawawi-40.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ جَوَامِعُ الكَلِمِ النَّبَوِيِّ الشَّرِيفِ ✦',
    coverMainTitle: 'الأَرْبَعُونَ النَّوَوِيَّةُ',
    coverSubtitle:
      'اثنان وأربعون حديثاً في أصول الإسلام والأخلاق والزهد والرقائق مع الفوائد الفقهية والنطق المتزامن',
    runningTitle: 'الأَحَادِيثُ الأَرْبَعُونَ النَّوَوِيَّةُ',
    chapters: NAWAWI_40_CHAPTERS,
    blocks: NAWAWI_40_BLOCKS,
  },
  {
    id: 'ruqyah-sakinah',
    cardTitle: 'رُقْيَةُ آيَاتِ السَّكِينَةِ وَالطُّمَأْنِينَةِ',
    cardBadge: 'آيَاتُ السَّكِينَةِ السِّتُّ + رُقْيَةُ الهَمِّ • ٤ أَبْوَابٍ + TTS',
    cardSubtitle:
      'آيات السكينة الست الكبرى وآيات انشراح الصدر والطمأنينة وأدعية ذهاب الهم والحزن والأرق بتلاوة القراء والنطق الصوتي المتقدم (TTS)',
    iconImage: '/art/icon-sakinah.webp',
    coverImage: '/art/cover-sakinah.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ بَرْدُ اليَقِينِ وَانْشِرَاحُ الصُّدُورِ ✦',
    coverMainTitle: 'آيَاتُ السَّكِينَةِ وَالطُّمَأْنِينَةِ',
    coverSubtitle:
      'رقية القلب الساكن والنفس المطمئنة من القرآن الكريم وصحيح السنة النبوية الشريفة',
    runningTitle: 'رُقْيَةُ آيَاتِ السَّكِينَةِ وَالطُّمَأْنِينَةِ',
    chapters: RUQYAH_SAKINAH_CHAPTERS,
    blocks: RUQYAH_SAKINAH_BLOCKS,
  },
  {
    id: 'adhkar-prayer',
    cardTitle: 'أَذْكَارُ بَعْدَ الصَّلَاةِ',
    cardBadge: 'مِنْ صَحِيحِ السُّنَّةِ • بَابَانِ + TTS',
    cardSubtitle:
      'الأذكار النبوية الصحيحة دبر كل صلاة مكتوبة: الاستغفار، التهليل الجامع، آية الكرسي، المعوذات، والتسبيح والتحميد والتكبير ٣٣×',
    iconImage: '/art/icon-adhkar-prayer.webp',
    coverImage: '/art/cover-morning.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ الأَوْرَادُ النَّبَوِيَّةُ دُبُرَ الصَّلَوَاتِ المَكْتُوبَةِ ✦',
    coverMainTitle: 'أَذْكَارُ الصَّلَاةِ',
    coverSubtitle:
      'الاستغفار والتهليل وآية الكرسي والتسبيحات المئوية مع العدادات والنطق المتزامن TTS',
    runningTitle: 'أَذْكَارُ بَعْدَ الصَّلَاةِ',
    chapters: PRAYER_ADHKAR_CHAPTERS,
    blocks: PRAYER_ADHKAR_BLOCKS,
  },
  {
    id: 'adhkar-sleep',
    cardTitle: 'أَذْكَارُ النَّوْمِ',
    cardBadge: 'حِصْنُ اللَّيْلِ وَالمَنَامِ • بَابَانِ + TTS',
    cardSubtitle:
      'آية الكرسي وخواتيم البقرة والنفث بالمعوذات الثلاث والتسبيح الفاطمي وأدعية الاضطجاع والسكينة قبل النوم',
    iconImage: '/art/icon-adhkar-sleep.webp',
    coverImage: '/art/cover-evening.webp',
    backCoverImage: '/art/back-cover.webp',
    coverKicker: '✦ حِصْنُ المُسْلِمِ عِنْدَ المَنَامِ وَاللَّيْلِ ✦',
    coverMainTitle: 'أَذْكَارُ النَّوْمِ',
    coverSubtitle:
      'الورد النبوي الكامل قبل النوم للحفظ والأمان والسكينة حتى الصباح مع العدادات والنطق TTS',
    runningTitle: 'أَذْكَارُ النَّوْمِ',
    chapters: SLEEP_ADHKAR_CHAPTERS,
    blocks: SLEEP_ADHKAR_BLOCKS,
  },
];

export function getLibraryBookById(id: LibraryBookId): LibraryBookDefinition {
  return LIBRARY_BOOKS.find((b) => b.id === id) || LIBRARY_BOOKS[0];
}
