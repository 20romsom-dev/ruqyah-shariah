export type BookThemeId =
  | 'emerald-cream'
  | 'kaaba-obsidian'
  | 'makkah-marble'
  | 'madinah-sage'
  | 'andalus-teal'
  | 'pure-light'
  | 'amber-parchment'
  | 'midnight-gold'
  | 'rose-ivory'
  | 'indigo-royal';

export type FlipStyleId = 'flip3d' | 'slide' | 'stack' | 'fade';

export interface BookThemeOption {
  id: BookThemeId;
  name: string;
  subtitle: string;
  badge?: string;
  swatchBg: string;
  swatchPaper: string;
  swatchAccent: string;
}

export interface FlipStyleOption {
  id: FlipStyleId;
  name: string;
  subtitle: string;
}

export const BOOK_THEMES: BookThemeOption[] = [
  {
    id: 'emerald-cream',
    name: 'المصحف الملكي',
    subtitle: 'زمردي وورق شاموا عاجي',
    badge: 'الافتراضي',
    swatchBg: '#062018',
    swatchPaper: '#fbf5e6',
    swatchAccent: '#d9a432',
  },
  {
    id: 'kaaba-obsidian',
    name: 'كسوة الكعبة (AMOLED)',
    subtitle: 'أسود فاحم موفّر للبطارية وذهب خالص',
    badge: 'جديد',
    swatchBg: '#050507',
    swatchPaper: '#0d0e12',
    swatchAccent: '#eab308',
  },
  {
    id: 'makkah-marble',
    name: 'رخام الحرم المكي',
    subtitle: 'رخامي فاتح عصري وذهب شامبين',
    badge: 'جديد',
    swatchBg: '#f3efe6',
    swatchPaper: '#fffdf9',
    swatchAccent: '#b8860b',
  },
  {
    id: 'madinah-sage',
    name: 'الروضة النبوية',
    subtitle: 'أخضر نعناعي هادئ وورق لؤلؤي مريح',
    badge: 'جديد',
    swatchBg: '#0c2b22',
    swatchPaper: '#eef6f1',
    swatchAccent: '#1f8a65',
  },
  {
    id: 'andalus-teal',
    name: 'فيروز قرطبة',
    subtitle: 'أزرق فيروزي عميق وإضاءة زمردية',
    badge: 'جديد',
    swatchBg: '#061d26',
    swatchPaper: '#0d2b36',
    swatchAccent: '#2dd4bf',
  },
  {
    id: 'midnight-gold',
    name: 'الداكن الملكي',
    subtitle: 'صفحة كحلية داكنة وخط ذهبي واضح',
    swatchBg: '#070a10',
    swatchPaper: '#121722',
    swatchAccent: '#f0c45a',
  },
  {
    id: 'pure-light',
    name: 'النهار الساطع',
    subtitle: 'صفحة بيضاء ناصعة وحبر فاحم',
    swatchBg: '#e8e4da',
    swatchPaper: '#ffffff',
    swatchAccent: '#0d5940',
  },
  {
    id: 'rose-ivory',
    name: 'الدمشقي العتيق',
    subtitle: 'صفحة وردية دمشقية وحبر عنابي عميق',
    swatchBg: '#260b14',
    swatchPaper: '#faebe6',
    swatchAccent: '#9e1c38',
  },
  {
    id: 'amber-parchment',
    name: 'الرقّ البردي',
    subtitle: 'صفحة بردي دافئة وحبر بني محروق',
    swatchBg: '#22150c',
    swatchPaper: '#eed9b5',
    swatchAccent: '#b8761c',
  },
  {
    id: 'indigo-royal',
    name: 'الأندلسي اللازوردي',
    subtitle: 'صفحة زرقاء سماوية وحبر نيلي فائق',
    swatchBg: '#0a152b',
    swatchPaper: '#eaf1fb',
    swatchAccent: '#1c4c96',
  },
];

export const FLIP_STYLES: FlipStyleOption[] = [
  {
    id: 'flip3d',
    name: 'تقليب كتاب ٣D',
    subtitle: 'انثناء ورقي واقعي ثلاثي الأبعاد',
  },
  {
    id: 'slide',
    name: 'انزلاق ناعم',
    subtitle: 'سحب أفقي سلس وسريع',
  },
  {
    id: 'stack',
    name: 'بطاقات متراكبة',
    subtitle: 'انزلاق مع عمق وتكبير لطيف',
  },
  {
    id: 'fade',
    name: 'تلاشي هادئ',
    subtitle: 'انتقال ناعم بدون حركة جانبية',
  },
];
