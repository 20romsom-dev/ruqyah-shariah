export interface ReciterInfo {
  id: string;
  name: string;
  shortName: string;
  styleLabel: string;
  folder: string;
  ruqyahFeatured?: boolean;
}

export const RECITERS: ReciterInfo[] = [
  {
    id: 'ahmad_nufais',
    name: 'الشيخ أحمد النفيس',
    shortName: 'أحمد النفيس',
    styleLabel: 'تلاوة خاشعة مؤثرة • مرتل كامل',
    folder: 'mp3quran:ahmad-nufais',
    ruqyahFeatured: true,
  },
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    shortName: 'مشاري العفاسي',
    styleLabel: 'مرتل نقي • مميز للرقية',
    folder: 'Alafasy_128kbps',
    ruqyahFeatured: true,
  },
  {
    id: 'fares',
    name: 'الشيخ فارس عبّاد',
    shortName: 'فارس عبّاد',
    styleLabel: 'أشهر أصوات الرقية الشرعية',
    folder: 'Fares_Abbad_64kbps',
    ruqyahFeatured: true,
  },
  {
    id: 'ajamy',
    name: 'الشيخ أحمد بن علي العجمي',
    shortName: 'أحمد العجمي',
    styleLabel: 'تلاوة قوية مؤثرة للرقية',
    folder: 'ahmed_ibn_ali_al_ajamy_128kbps',
    ruqyahFeatured: true,
  },
  {
    id: 'qatami',
    name: 'الشيخ ناصر القطامي',
    shortName: 'ناصر القطامي',
    styleLabel: 'تلاوة خاشعة لآيات الشفاء',
    folder: 'Nasser_Alqatami_128kbps',
    ruqyahFeatured: true,
  },
  {
    id: 'muaiqly',
    name: 'الشيخ ماهر المعيقلي',
    shortName: 'ماهر المعيقلي',
    styleLabel: 'إمام الحرم المكي • مرتل',
    folder: 'MaherAlMuaiqly128kbps',
    ruqyahFeatured: true,
  },
  {
    id: 'dussary',
    name: 'الشيخ ياسر الدوسري',
    shortName: 'ياسر الدوسري',
    styleLabel: 'إمام الحرم المكي • خاشع',
    folder: 'Yasser_Ad-Dussary_128kbps',
  },
  {
    id: 'ghamadi',
    name: 'الشيخ سعد الغامدي',
    shortName: 'سعد الغامدي',
    styleLabel: 'تلاوة هادئة مطمئنة',
    folder: 'Ghamadi_40kbps',
  },
  {
    id: 'minshawy_murattal',
    name: 'الشيخ محمد صديق المنشاوي',
    shortName: 'المنشاوي (مرتل)',
    styleLabel: 'الصوت الباكي • مرتل',
    folder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'minshawy_mujawwad',
    name: 'الشيخ محمد صديق المنشاوي (مجوّد)',
    shortName: 'المنشاوي (مجوّد)',
    styleLabel: 'تجويد روحاني عميق',
    folder: 'Minshawy_Mujawwad_192kbps',
  },
  {
    id: 'abdulbasit_murattal',
    name: 'الشيخ عبد الباسط عبد الصمد',
    shortName: 'عبد الباسط (مرتل)',
    styleLabel: 'مرتل فخم عالي الجودة',
    folder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'abdulbasit_mujawwad',
    name: 'الشيخ عبد الباسط عبد الصمد (مجوّد)',
    shortName: 'عبد الباسط (مجوّد)',
    styleLabel: 'تجويد مهيب خاشع',
    folder: 'Abdul_Basit_Mujawwad_128kbps',
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    shortName: 'الحصري',
    styleLabel: 'المصحف المرتل المتقن',
    folder: 'Husary_128kbps',
  },
  {
    id: 'sudais',
    name: 'الشيخ عبد الرحمن السديس',
    shortName: 'عبد الرحمن السديس',
    styleLabel: 'الحرم المكي الشريف',
    folder: 'Abdurrahmaan_As-Sudais_192kbps',
  },
  {
    id: 'shuraym',
    name: 'الشيخ سعود الشريم',
    shortName: 'سعود الشريم',
    styleLabel: 'تلاوة سريعة حاسمة',
    folder: 'Saood_ash-Shuraym_128kbps',
  },
];

export function buildAyahAudioUrl(reciterFolder: string, surahNumber: number, ayahNumber: number): string {
  const s = String(surahNumber).padStart(3, '0');
  if (reciterFolder.startsWith('mp3quran:')) {
    const slug = reciterFolder.replace('mp3quran:', '');
    return `https://cdn.mp3quran.net/audio/${slug}/r1/${s}.mp3`;
  }
  const a = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reciterFolder}/${s}${a}.mp3`;
}
