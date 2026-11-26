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

export type LibraryBookId =
  | 'mas-ashiq'
  | 'ruqyah-shariah'
  | 'adhkar-morning'
  | 'adhkar-evening'
  | 'ghareeb-mosuli';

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
];

export function getLibraryBookById(id: LibraryBookId): LibraryBookDefinition {
  return LIBRARY_BOOKS.find((b) => b.id === id) || LIBRARY_BOOKS[0];
}
