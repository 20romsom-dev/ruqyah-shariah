export interface SheikhFolderProfile {
  id: string;
  name: string;
  shortName: string;
  styleBadge: string;
  description: string;
  serverBaseUrl: string;
  fallbackBaseUrl?: string;
}

export const SHEIKHS_AUDIO_FOLDERS: SheikhFolderProfile[] = [
  {
    id: 'ahmad-nufais',
    name: 'الشيخ أحمد النفيس',
    shortName: 'أحمد النفيس',
    styleBadge: 'مرتل خاشع • ١١٤ سورة',
    description: 'تلاوات هادئة وخاشعة تلامس القلب لكامل سور القرآن الكريم',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/',
  },
  {
    id: 'mishary-alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    shortName: 'مشاري العفاسي',
    styleBadge: 'مرتل نقي • ١١٤ سورة',
    description: 'المصحف المرتل الكامل بصوت الشيخ مشاري العفاسي',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
  },
  {
    id: 'maher-muaiqly',
    name: 'الشيخ ماهر المعيقلي',
    shortName: 'ماهر المعيقلي',
    styleBadge: 'الحرم المكي • ١١٤ سورة',
    description: 'تلاوة إمام الحرم المكي الشريف لكامل المصحف الشريف',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
  },
  {
    id: 'abdulrahman-sudais',
    name: 'الشيخ عبد الرحمن السديس',
    shortName: 'السديس',
    styleBadge: 'الحرم المكي • ١١٤ سورة',
    description: 'المصحف المرتل الكامل بصوت الشيخ عبد الرحمن السديس',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',
  },
  {
    id: 'saud-shuraim',
    name: 'الشيخ سعود الشريم',
    shortName: 'الشريم',
    styleBadge: 'الحرم المكي • ١١٤ سورة',
    description: 'تلاوة الشيخ سعود الشريم المتقنة لكامل سور القرآن',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
  },
  {
    id: 'mahmoud-banna-mujawwad',
    name: 'الشيخ محمود علي البنا (المجوّد)',
    shortName: 'البنا مجوّد',
    styleBadge: 'المصحف المجوّد • ١١٤ سورة',
    description: 'المصحف المجوّد الخاشع من مدرسة التلاوة المصرية الأصيلة',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r2/',
  },
  {
    id: 'mahmoud-husary-mujawwad',
    name: 'الشيخ محمود خليل الحصري (المجوّد)',
    shortName: 'الحصري مجوّد',
    styleBadge: 'المصحف المجوّد • ١١٤ سورة',
    description: 'المصحف المجوّد المتقن بصوت شيخ المقارئ المصرية',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r2/',
  },
  {
    id: 'muhammad-minshawi-mujawwad',
    name: 'الشيخ محمد صديق المنشاوي (المجوّد)',
    shortName: 'المنشاوي مجوّد',
    styleBadge: 'المصحف المجوّد • ١١٤ سورة',
    description: 'الصوت الباكي الخاشع — المصحف المجوّد الكامل',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r2/',
  },
  {
    id: 'abdulbasit-mujawwad',
    name: 'الشيخ عبد الباسط عبد الصمد (المجوّد)',
    shortName: 'عبد الباسط مجوّد',
    styleBadge: 'المصحف المجوّد • ١١٤ سورة',
    description: 'صوت مكة والمدرسة الذهبية — المصحف المجوّد الكامل',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/',
  },
  {
    id: 'nasser-qatami',
    name: 'الشيخ ناصر القطامي',
    shortName: 'ناصر القطامي',
    styleBadge: 'مرتل خاشع • ١١٤ سورة',
    description: 'تلاوة مؤثرة وخاشعة لكامل سور القرآن الكريم',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/',
  },
  {
    id: 'yasser-dosari',
    name: 'الشيخ ياسر الدوسري',
    shortName: 'ياسر الدوسري',
    styleBadge: 'الحرم المكي • ١١٤ سورة',
    description: 'تلاوة إمام الحرم المكي الشريف بصوت ندي وخاشع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
  },
  {
    id: 'abdullah-juhani',
    name: 'الشيخ عبد الله عواد الجهني',
    shortName: 'عبد الله الجهني',
    styleBadge: 'الحرم المكي • ١١٤ سورة',
    description: 'المصحف المرتل الكامل بصوت الشيخ عبد الله الجهني',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/',
  },
  {
    id: 'ahmad-naina',
    name: 'الشيخ أحمد نعينع',
    shortName: 'أحمد نعينع',
    styleBadge: 'مرتل مصري • ١١٤ سورة',
    description: 'المصحف الكامل بصوت القارئ المصري الشيخ أحمد نعينع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/ahmad-naina/r1/',
  },
  {
    id: 'abu-aynayn-shuaisha',
    name: 'الشيخ أبو العينين شعيشع',
    shortName: 'أبو العينين شعيشع',
    styleBadge: 'كلاسيكي نادر • ١١٤ سورة',
    description: 'تلاوات نادرة وعتيقة من كبار قراء مصر الأوائل',
    serverBaseUrl: 'https://archive.org/download/Shuaisha-Quran-MP3/',
    fallbackBaseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r2/',
  },
];

export function buildSheikhSurahUrl(sheikh: SheikhFolderProfile, surahNumber: number, useFallback = false): string {
  const s = String(surahNumber).padStart(3, '0');
  const base = useFallback && sheikh.fallbackBaseUrl ? sheikh.fallbackBaseUrl : sheikh.serverBaseUrl;
  return `${base}${s}.mp3`;
}
