export type NufaisCinemaKind = 'sakinah' | 'ruqyah';

export interface NufaisCinemaVerseItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  label: string;
  text: string;
  bgImage: string;
  audioUrl: string;
  startSec: number;
  endSec: number;
}

export const NUFAIS_YOUTUBE_LINKS: Record<NufaisCinemaKind, string> = {
  sakinah: 'https://youtu.be/jfZ_tCupttk',
  ruqyah: 'https://youtu.be/BVtCjMyJ320',
};

export const NUFAIS_CINEMA_GALLERY: string[] = [
  "/art/nufais_bg_01.webp",
  "/art/nufais_bg_02.webp",
  "/art/nufais_bg_03.webp",
  "/art/nufais_bg_04.webp",
  "/art/plate-sakinah-fath.webp",
  "/art/plate-sakinah-inshirah.webp",
  "/art/cinema-morning-oasis.webp",
  "/art/cinema-evening-garden.webp",
  "/art/cinema-morning-mosque.webp",
  "/art/cinema-evening-sanctuary.webp",
  "/art/rawdah-madinah.webp",
  "/art/quranic-light.webp",
  "/art/cinema-morning-colonnade.webp",
  "/art/cinema-evening-desert.webp",
  "/art/plate-morning-sunrise.webp",
  "/art/plate-evening-serenity.webp",
  "/art/fortress-shield.webp",
  "/art/plate-hizb-fortress.webp",
  "/art/cinema-iqamah-mihrab.webp",
  "/art/mihrab-dua.webp",
  "/art/plate-prophetic-shifa.webp",
  "/art/plate-sihr-ayn.webp",
  "/art/cinema-kahf-friday.webp",
  "/art/night-adhkar.webp",
  "/art/home-blessing.webp",
  "/art/plate-hizb-khazain.webp",
  "/art/plate-hadith-dhikr.webp",
  "/art/plate-hadith-rahmah.webp",
  "/art/plate-hadith-iman.webp",
  "/art/plate-hadith-niyyah.webp",
  "/art/plate-hadith-akhlaq.webp",
  "/art/plate-aliyyah-qadiriyyah.webp"
];

export const NUFAIS_CINEMA_ITEMS: Record<NufaisCinemaKind, NufaisCinemaVerseItem[]> = {
  "sakinah": [
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 248,
      "label": "آية السكينة الأولى — سورة البقرة",
      "text": "وَقَالَ لَهُمْ نَبِيُّهُمْ إِنَّ ءَايَةَ مُلْكِهِۦٓ أَن يَأْتِيَكُمُ ٱلتَّابُوتُ فِيهِ سَكِينَةٌۭ مِّن رَّبِّكُمْ وَبَقِيَّةٌۭ مِّمَّا تَرَكَ ءَالُ مُوسَىٰ وَءَالُ هَٰرُونَ تَحْمِلُهُ ٱلْمَلَٰٓئِكَةُ ۚ إِنَّ فِى ذَٰلِكَ لَءَايَةًۭ لَّكُمْ إِن كُنتُم مُّؤْمِنِينَ",
      "bgImage": "/art/nufais_bg_01.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 6043.5,
      "endSec": 6075.08
    },
    {
      "surahNumber": 9,
      "surahName": "سُورَةُ التَّوۡبَةِ",
      "ayahNumber": 26,
      "label": "آية السكينة الثانية — سورة التوبة",
      "text": "ثُمَّ أَنزَلَ ٱللَّهُ سَكِينَتَهُۥ عَلَىٰ رَسُولِهِۦ وَعَلَى ٱلْمُؤْمِنِينَ وَأَنزَلَ جُنُودًۭا لَّمْ تَرَوْهَا وَعَذَّبَ ٱلَّذِينَ كَفَرُوا۟ ۚ وَذَٰلِكَ جَزَآءُ ٱلْكَٰفِرِينَ",
      "bgImage": "/art/nufais_bg_02.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/009.mp3",
      "startSec": 635.1,
      "endSec": 661.92
    },
    {
      "surahNumber": 9,
      "surahName": "سُورَةُ التَّوۡبَةِ",
      "ayahNumber": 40,
      "label": "آية السكينة الثالثة — سورة التوبة",
      "text": "إِلَّا تَنصُرُوهُ فَقَدْ نَصَرَهُ ٱللَّهُ إِذْ أَخْرَجَهُ ٱلَّذِينَ كَفَرُوا۟ ثَانِىَ ٱثْنَيْنِ إِذْ هُمَا فِى ٱلْغَارِ إِذْ يَقُولُ لِصَٰحِبِهِۦ لَا تَحْزَنْ إِنَّ ٱللَّهَ مَعَنَا ۖ فَأَنزَلَ ٱللَّهُ سَكِينَتَهُۥ عَلَيْهِ وَأَيَّدَهُۥ بِجُنُودٍۢ لَّمْ تَرَوْهَا وَجَعَلَ كَلِمَةَ ٱلَّذِينَ كَفَرُوا۟ ٱلسُّفْلَىٰ ۗ وَكَلِمَةُ ٱللَّهِ هِىَ ٱلْعُلْيَا ۗ وَٱللَّهُ عَزِيزٌ حَكِيمٌ",
      "bgImage": "/art/nufais_bg_03.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/009.mp3",
      "startSec": 1112.94,
      "endSec": 1181.16
    },
    {
      "surahNumber": 48,
      "surahName": "سُورَةُ الفَتۡحِ",
      "ayahNumber": 4,
      "label": "آية السكينة الرابعة — سورة الفتح",
      "text": "هُوَ ٱلَّذِىٓ أَنزَلَ ٱلسَّكِينَةَ فِى قُلُوبِ ٱلْمُؤْمِنِينَ لِيَزْدَادُوٓا۟ إِيمَٰنًۭا مَّعَ إِيمَٰنِهِمْ ۗ وَلِلَّهِ جُنُودُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ ۚ وَكَانَ ٱللَّهُ عَلِيمًا حَكِيمًۭا",
      "bgImage": "/art/nufais_bg_04.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/048.mp3",
      "startSec": 41.22,
      "endSec": 69.48
    },
    {
      "surahNumber": 48,
      "surahName": "سُورَةُ الفَتۡحِ",
      "ayahNumber": 18,
      "label": "آية السكينة الخامسة — سورة الفتح",
      "text": "۞ لَّقَدْ رَضِىَ ٱللَّهُ عَنِ ٱلْمُؤْمِنِينَ إِذْ يُبَايِعُونَكَ تَحْتَ ٱلشَّجَرَةِ فَعَلِمَ مَا فِى قُلُوبِهِمْ فَأَنزَلَ ٱلسَّكِينَةَ عَلَيْهِمْ وَأَثَٰبَهُمْ فَتْحًۭا قَرِيبًۭا",
      "bgImage": "/art/plate-sakinah-fath.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/048.mp3",
      "startSec": 404.3,
      "endSec": 427.82
    },
    {
      "surahNumber": 48,
      "surahName": "سُورَةُ الفَتۡحِ",
      "ayahNumber": 26,
      "label": "آية السكينة السادسة — سورة الفتح",
      "text": "إِذْ جَعَلَ ٱلَّذِينَ كَفَرُوا۟ فِى قُلُوبِهِمُ ٱلْحَمِيَّةَ حَمِيَّةَ ٱلْجَٰهِلِيَّةِ فَأَنزَلَ ٱللَّهُ سَكِينَتَهُۥ عَلَىٰ رَسُولِهِۦ وَعَلَى ٱلْمُؤْمِنِينَ وَأَلْزَمَهُمْ كَلِمَةَ ٱلتَّقْوَىٰ وَكَانُوٓا۟ أَحَقَّ بِهَا وَأَهْلَهَا ۚ وَكَانَ ٱللَّهُ بِكُلِّ شَىْءٍ عَلِيمًۭا",
      "bgImage": "/art/plate-sakinah-inshirah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/048.mp3",
      "startSec": 576.1,
      "endSec": 614.5
    },
    {
      "surahNumber": 13,
      "surahName": "سُورَةُ الرَّعۡدِ",
      "ayahNumber": 28,
      "label": "ألا بذكر الله تطمئن القلوب — سورة الرعد",
      "text": "ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
      "bgImage": "/art/cinema-morning-oasis.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/013.mp3",
      "startSec": 843.46,
      "endSec": 863.54
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 1,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ",
      "bgImage": "/art/cinema-evening-garden.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 3.88,
      "endSec": 6.72
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 2,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "وَوَضَعْنَا عَنكَ وِزْرَكَ",
      "bgImage": "/art/cinema-morning-mosque.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 6.72,
      "endSec": 11.32
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 3,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "ٱلَّذِىٓ أَنقَضَ ظَهْرَكَ",
      "bgImage": "/art/cinema-evening-sanctuary.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 11.32,
      "endSec": 15.62
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 4,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "وَرَفَعْنَا لَكَ ذِكْرَكَ",
      "bgImage": "/art/rawdah-madinah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 15.62,
      "endSec": 18.62
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 5,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
      "bgImage": "/art/quranic-light.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 18.62,
      "endSec": 23.44
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 6,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "إِنَّ مَعَ ٱلْعُسْرِ يُسْرًۭا",
      "bgImage": "/art/cinema-morning-colonnade.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 23.44,
      "endSec": 28.58
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 7,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "فَإِذَا فَرَغْتَ فَٱنصَبْ",
      "bgImage": "/art/cinema-evening-desert.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 28.58,
      "endSec": 33.6
    },
    {
      "surahNumber": 94,
      "surahName": "سُورَةُ الشَّرۡحِ",
      "ayahNumber": 8,
      "label": "سورة الشرح — إن مع العسر يسراً",
      "text": "وَإِلَىٰ رَبِّكَ فَٱرْغَب",
      "bgImage": "/art/plate-morning-sunrise.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/094.mp3",
      "startSec": 33.6,
      "endSec": 36.52
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 255,
      "label": "آية الكرسي — أعظم آية في القرآن للحفظ والسكينة",
      "text": "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ",
      "bgImage": "/art/plate-evening-serenity.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 6292.36,
      "endSec": 6360.04
    }
  ],
  "ruqyah": [
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 1,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
      "bgImage": "/art/nufais_bg_03.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 0.24,
      "endSec": 0.82
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 2,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ",
      "bgImage": "/art/nufais_bg_02.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 0.84,
      "endSec": 5.38
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 3,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
      "bgImage": "/art/fortress-shield.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 5.38,
      "endSec": 9.88
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 4,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "مَٰلِكِ يَوْمِ ٱلدِّينِ",
      "bgImage": "/art/plate-hizb-fortress.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 9.88,
      "endSec": 14.66
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 5,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
      "bgImage": "/art/cinema-iqamah-mihrab.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 14.66,
      "endSec": 20.88
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 6,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ",
      "bgImage": "/art/mihrab-dua.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 20.88,
      "endSec": 26.7
    },
    {
      "surahNumber": 1,
      "surahName": "سُورَةُ ٱلْفَاتِحَةِ",
      "ayahNumber": 7,
      "label": "سورة الفاتحة — الشافية الكافية",
      "text": "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ",
      "bgImage": "/art/nufais_bg_01.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/001.mp3",
      "startSec": 26.7,
      "endSec": 43.52
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 1,
      "label": "أوائل سورة البقرة — الهدى والتحصين",
      "text": "الٓمٓ",
      "bgImage": "/art/plate-prophetic-shifa.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 59.72,
      "endSec": 69.88
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 2,
      "label": "أوائل سورة البقرة — الهدى والتحصين",
      "text": "ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ",
      "bgImage": "/art/plate-sihr-ayn.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 69.88,
      "endSec": 82.98
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 3,
      "label": "أوائل سورة البقرة — الهدى والتحصين",
      "text": "ٱلَّذِينَ يُؤْمِنُونَ بِٱلْغَيْبِ وَيُقِيمُونَ ٱلصَّلَوٰةَ وَمِمَّا رَزَقْنَٰهُمْ يُنفِقُونَ",
      "bgImage": "/art/quranic-light.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 82.98,
      "endSec": 93.02
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 4,
      "label": "أوائل سورة البقرة — الهدى والتحصين",
      "text": "وَٱلَّذِينَ يُؤْمِنُونَ بِمَآ أُنزِلَ إِلَيْكَ وَمَآ أُنزِلَ مِن قَبْلِكَ وَبِٱلْءَاخِرَةِ هُمْ يُوقِنُونَ",
      "bgImage": "/art/cinema-kahf-friday.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 93.02,
      "endSec": 104.74
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 5,
      "label": "أوائل سورة البقرة — الهدى والتحصين",
      "text": "أُو۟لَٰٓئِكَ عَلَىٰ هُدًۭى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ",
      "bgImage": "/art/nufais_bg_04.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 104.74,
      "endSec": 119.44
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 255,
      "label": "آية الكرسي — الحصن الأعظم",
      "text": "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ",
      "bgImage": "/art/night-adhkar.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 6292.36,
      "endSec": 6360.04
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 285,
      "label": "خواتيم سورة البقرة — الكفاية والحفظ",
      "text": "ءَامَنَ ٱلرَّسُولُ بِمَآ أُنزِلَ إِلَيْهِ مِن رَّبِّهِۦ وَٱلْمُؤْمِنُونَ ۚ كُلٌّ ءَامَنَ بِٱللَّهِ وَمَلَٰٓئِكَتِهِۦ وَكُتُبِهِۦ وَرُسُلِهِۦ لَا نُفَرِّقُ بَيْنَ أَحَدٍۢ مِّن رُّسُلِهِۦ ۚ وَقَالُوا۟ سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ ٱلْمَصِيرُ",
      "bgImage": "/art/home-blessing.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 7353.12,
      "endSec": 7387.96
    },
    {
      "surahNumber": 2,
      "surahName": "سُورَةُ البَقَرَةِ",
      "ayahNumber": 286,
      "label": "خواتيم سورة البقرة — الكفاية والحفظ",
      "text": "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًۭا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ",
      "bgImage": "/art/rawdah-madinah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
      "startSec": 7387.96,
      "endSec": 7455.38
    },
    {
      "surahNumber": 10,
      "surahName": "سُورَةُ يُونُسَ",
      "ayahNumber": 81,
      "label": "آيات إبطال السحر — سورة يونس",
      "text": "فَلَمَّآ أَلْقَوْا۟ قَالَ مُوسَىٰ مَا جِئْتُم بِهِ ٱلسِّحْرُ ۖ إِنَّ ٱللَّهَ سَيُبْطِلُهُۥٓ ۖ إِنَّ ٱللَّهَ لَا يُصْلِحُ عَمَلَ ٱلْمُفْسِدِينَ",
      "bgImage": "/art/cinema-evening-sanctuary.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/010.mp3",
      "startSec": 1942.18,
      "endSec": 1963.22
    },
    {
      "surahNumber": 10,
      "surahName": "سُورَةُ يُونُسَ",
      "ayahNumber": 82,
      "label": "آيات إبطال السحر — سورة يونس",
      "text": "وَيُحِقُّ ٱللَّهُ ٱلْحَقَّ بِكَلِمَٰتِهِۦ وَلَوْ كَرِهَ ٱلْمُجْرِمُونَ",
      "bgImage": "/art/cinema-morning-mosque.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/010.mp3",
      "startSec": 1963.22,
      "endSec": 1971.64
    },
    {
      "surahNumber": 17,
      "surahName": "سُورَةُ الإِسۡرَاءِ",
      "ayahNumber": 82,
      "label": "آيات الشفاء — سورة الإسراء",
      "text": "وَنُنَزِّلُ مِنَ ٱلْقُرْءَانِ مَا هُوَ شِفَآءٌۭ وَرَحْمَةٌۭ لِّلْمُؤْمِنِينَ ۙ وَلَا يَزِيدُ ٱلظَّٰلِمِينَ إِلَّا خَسَارًۭا",
      "bgImage": "/art/plate-hizb-khazain.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/017.mp3",
      "startSec": 1591.36,
      "endSec": 1626.74
    },
    {
      "surahNumber": 26,
      "surahName": "سُورَةُ الشُّعَرَاءِ",
      "ayahNumber": 80,
      "label": "آيات الشفاء — سورة الشعراء",
      "text": "وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ",
      "bgImage": "/art/plate-hadith-dhikr.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/026.mp3",
      "startSec": 735.5,
      "endSec": 741.38
    },
    {
      "surahNumber": 41,
      "surahName": "سُورَةُ فُصِّلَتۡ",
      "ayahNumber": 44,
      "label": "آيات الشفاء — سورة فصلت",
      "text": "وَلَوْ جَعَلْنَٰهُ قُرْءَانًا أَعْجَمِيًّۭا لَّقَالُوا۟ لَوْلَا فُصِّلَتْ ءَايَٰتُهُۥٓ ۖ ءَا۬عْجَمِىٌّۭ وَعَرَبِىٌّۭ ۗ قُلْ هُوَ لِلَّذِينَ ءَامَنُوا۟ هُدًۭى وَشِفَآءٌۭ ۖ وَٱلَّذِينَ لَا يُؤْمِنُونَ فِىٓ ءَاذَانِهِمْ وَقْرٌۭ وَهُوَ عَلَيْهِمْ عَمًى ۚ أُو۟لَٰٓئِكَ يُنَادَوْنَ مِن مَّكَانٍۭ بَعِيدٍۢ",
      "bgImage": "/art/plate-hadith-rahmah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/041.mp3",
      "startSec": 746.36,
      "endSec": 785.4
    },
    {
      "surahNumber": 112,
      "surahName": "سُورَةُ الإِخۡلَاصِ",
      "ayahNumber": 1,
      "label": "سورة الإخلاص — التوحيد والحفظ",
      "text": "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
      "bgImage": "/art/plate-hadith-iman.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/112.mp3",
      "startSec": 4.011,
      "endSec": 6.846
    },
    {
      "surahNumber": 112,
      "surahName": "سُورَةُ الإِخۡلَاصِ",
      "ayahNumber": 2,
      "label": "سورة الإخلاص — التوحيد والحفظ",
      "text": "ٱللَّهُ ٱلصَّمَدُ",
      "bgImage": "/art/plate-hadith-niyyah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/112.mp3",
      "startSec": 6.846,
      "endSec": 9.429
    },
    {
      "surahNumber": 112,
      "surahName": "سُورَةُ الإِخۡلَاصِ",
      "ayahNumber": 3,
      "label": "سورة الإخلاص — التوحيد والحفظ",
      "text": "لَمْ يَلِدْ وَلَمْ يُولَدْ",
      "bgImage": "/art/plate-hadith-akhlaq.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/112.mp3",
      "startSec": 9.429,
      "endSec": 12.663
    },
    {
      "surahNumber": 112,
      "surahName": "سُورَةُ الإِخۡلَاصِ",
      "ayahNumber": 4,
      "label": "سورة الإخلاص — التوحيد والحفظ",
      "text": "وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ",
      "bgImage": "/art/plate-aliyyah-qadiriyyah.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/112.mp3",
      "startSec": 12.663,
      "endSec": 16.8
    },
    {
      "surahNumber": 113,
      "surahName": "سُورَةُ الفَلَقِ",
      "ayahNumber": 1,
      "label": "سورة الفلق — الاستعاذة من الشر والحسد",
      "text": "قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ",
      "bgImage": "/art/nufais_bg_03.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/113.mp3",
      "startSec": 3.52,
      "endSec": 6.7
    },
    {
      "surahNumber": 113,
      "surahName": "سُورَةُ الفَلَقِ",
      "ayahNumber": 2,
      "label": "سورة الفلق — الاستعاذة من الشر والحسد",
      "text": "مِن شَرِّ مَا خَلَقَ",
      "bgImage": "/art/nufais_bg_02.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/113.mp3",
      "startSec": 6.7,
      "endSec": 10.8
    },
    {
      "surahNumber": 113,
      "surahName": "سُورَةُ الفَلَقِ",
      "ayahNumber": 3,
      "label": "سورة الفلق — الاستعاذة من الشر والحسد",
      "text": "وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ",
      "bgImage": "/art/fortress-shield.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/113.mp3",
      "startSec": 10.8,
      "endSec": 16.72
    },
    {
      "surahNumber": 113,
      "surahName": "سُورَةُ الفَلَقِ",
      "ayahNumber": 4,
      "label": "سورة الفلق — الاستعاذة من الشر والحسد",
      "text": "وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ",
      "bgImage": "/art/plate-hizb-fortress.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/113.mp3",
      "startSec": 16.72,
      "endSec": 23.78
    },
    {
      "surahNumber": 113,
      "surahName": "سُورَةُ الفَلَقِ",
      "ayahNumber": 5,
      "label": "سورة الفلق — الاستعاذة من الشر والحسد",
      "text": "وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ",
      "bgImage": "/art/cinema-iqamah-mihrab.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/113.mp3",
      "startSec": 23.78,
      "endSec": 29.64
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 1,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ",
      "bgImage": "/art/mihrab-dua.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 3.68,
      "endSec": 10.26
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 2,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "مَلِكِ ٱلنَّاسِ",
      "bgImage": "/art/nufais_bg_01.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 10.26,
      "endSec": 13.18
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 3,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "إِلَٰهِ ٱلنَّاسِ",
      "bgImage": "/art/plate-prophetic-shifa.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 13.18,
      "endSec": 18.1
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 4,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ",
      "bgImage": "/art/plate-sihr-ayn.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 18.1,
      "endSec": 25.38
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 5,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ",
      "bgImage": "/art/quranic-light.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 25.38,
      "endSec": 33.04
    },
    {
      "surahNumber": 114,
      "surahName": "سُورَةُ النَّاسِ",
      "ayahNumber": 6,
      "label": "سورة الناس — الاستعاذة من الوسواس",
      "text": "مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ",
      "bgImage": "/art/cinema-kahf-friday.webp",
      "audioUrl": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/114.mp3",
      "startSec": 33.04,
      "endSec": 41.4
    }
  ]
};
