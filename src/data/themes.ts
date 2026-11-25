export type BookThemeId =
  | 'emerald-cream'
  | 'amber-parchment'
  | 'midnight-gold'
  | 'indigo-royal'
  | 'rose-ivory';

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
    subtitle: 'زمردي وعاجي مذهّب',
    swatchBg: '#062018',
    swatchPaper: '#fbf6ea',
    swatchAccent: '#d9a432',
  },
  {
    id: 'amber-parchment',
    name: 'الرقّ العتيق',
    subtitle: 'خشبي دافئ وورق بردي',
    swatchBg: '#23160d',
    swatchPaper: '#f5e8cf',
    swatchAccent: '#c4862b',
  },
  {
    id: 'midnight-gold',
    name: 'الليل الهادئ',
    subtitle: 'وضع ليلي مريح للعين',
    swatchBg: '#0b0e14',
    swatchPaper: '#161b24',
    swatchAccent: '#e2b955',
  },
  {
    id: 'indigo-royal',
    name: 'الأندلسي النيلي',
    subtitle: 'أزرق ملكي وورق لؤلؤي',
    swatchBg: '#0c162c',
    swatchPaper: '#f4f6fb',
    swatchAccent: '#d4a33d',
  },
  {
    id: 'rose-ivory',
    name: 'الدمشقي الهادئ',
    subtitle: 'عنابي دافئ وعاجي ناعم',
    swatchBg: '#260d15',
    swatchPaper: '#fdf5f2',
    swatchAccent: '#cf9638',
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
