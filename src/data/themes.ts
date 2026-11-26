export type BookThemeId =
  | 'emerald-cream'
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
    swatchBg: '#062018',
    swatchPaper: '#fbf5e6',
    swatchAccent: '#d9a432',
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
    id: 'midnight-gold',
    name: 'الداكن الملكي',
    subtitle: 'صفحة كحلية داكنة وخط ذهبي واضح',
    swatchBg: '#070a10',
    swatchPaper: '#121722',
    swatchAccent: '#f0c45a',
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
