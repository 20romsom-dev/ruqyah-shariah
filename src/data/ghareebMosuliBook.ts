import transcriptRaw from './ghareebTranscript.json';
import type { BookBlock, ChapterMeta } from './bookContent';

export const GHAREEB_AUDIO_URL = '/audio/ghareeb_mosuli_full.mp3';

export type GhareebSegmentCategory = 'speech' | 'dua' | 'quran';

export interface GhareebQuranRef {
  surahNumber: number;
  surahName: string;
  ayahStart: number;
  ayahEnd: number;
  label: string;
  uthmaniText: string;
}

export interface GhareebTimedSegment {
  id: string;
  index: number;
  startSec: number;
  endSec: number;
  category: GhareebSegmentCategory;
  spokenText: string;
  quranRef?: GhareebQuranRef;
  reviewNote?: string;
}

export interface GhareebReviewNote {
  segmentId: string;
  startSec: number;
  endSec: number;
  quranRef?: string;
  uthmaniText?: string;
  note: string;
}

export interface GhareebTranscriptBundle {
  metadata: {
    title: string;
    audioFile: string;
    durationSec: number;
    quranReferenceEdition: string;
    methodology: string;
    totalSegments: number;
    reviewNotesCount: number;
    unclearCount: number;
  };
  reviewNotes: GhareebReviewNote[];
  segments: GhareebTimedSegment[];
}

export const GHAREEB_TRANSCRIPT = transcriptRaw as GhareebTranscriptBundle;
export const GHAREEB_SEGMENTS: GhareebTimedSegment[] = GHAREEB_TRANSCRIPT.segments;

/** Maps BookBlock sourceBlockId -> [startSec, endSec][] for the 3D Book Reader mode */
export const GHAREEB_CLIPS: Record<string, [number, number][]> = {};

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[Number(d)]);
export const formatGhareebTimestamp = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${ar(String(m).padStart(2, '0'))}:${ar(String(s).padStart(2, '0'))}`;
};

const CHAPTER_DEFS = [
  {
    from: 0,
    label: 'البَابُ الأَوَّلُ',
    title: 'الافْتِتَاحُ وَالتَّحْصِينُ وَفَاتِحَةُ الكِتَابِ',
    short: 'الافتتاح والفاتحة',
    sub: 'خطبة الحاجة وأدعية التحصين المأثورة وتلاوة سورة الفاتحة',
    epigraph: '«بِسْمِ اللَّهِ أَرْقِيكُمْ وَاللَّهُ يَشْفِيكُمْ مِنْ كُلِّ دَاءٍ فِيكُمْ»',
    image: '/art/quranic-light.webp',
  },
  {
    from: 181,
    label: 'البَابُ الثَّانِي',
    title: 'آيَاتُ البَقَرَةِ وَآلِ عِمْرَانَ وَالنِّسَاءِ وَالمَائِدَةِ وَالأَنْعَامِ',
    short: 'البقرة إلى الأنعام',
    sub: 'آيات إبطال المس والفحشاء مع التكرار الصوتي والأدعية المتخللة',
    epigraph: '«إِنَّمَا يَأْمُرُكُمْ بِالسُّوءِ وَالْفَحْشَاءِ»',
    image: '/art/fortress-shield.webp',
  },
  {
    from: 1255,
    label: 'البَابُ الثَّالِثُ',
    title: 'مِنْ سُورَةِ الأَعْرَافِ إِلَى سُورَةِ النُّورِ',
    short: 'الأعراف إلى النور',
    sub: 'آيات الأعراف ويونس وهود ويوسف والحجر والإسراء والكهف ومريم وطه والأنبياء والمؤمنون والنور',
    epigraph: '«كَذَٰلِكَ لِنَصْرِفَ عَنْهُ السُّوءَ وَالْفَحْشَاءَ»',
    image: '/art/mihrab-dua.webp',
  },
  {
    from: 2626,
    label: 'البَابُ الرَّابِعُ',
    title: 'مِنْ سُورَةِ الشُّعَرَاءِ إِلَى المُعَوِّذَتَيْنِ',
    short: 'الشعراء إلى الناس',
    sub: 'آيات الشعراء والنمل ولقمان والسجدة والأحزاب وسبأ والشورى والأحقاف والفتح والرحمن والواقعة والقلم والمعوذتين',
    epigraph: '«وَحِيلَ بَيْنَهُمْ وَبَيْنَ مَا يَشْتَهُونَ»',
    image: '/art/night-adhkar.webp',
  },
  {
    from: 3248,
    label: 'البَابُ الخَامِسُ',
    title: 'أَدْعِيَةُ الرُّقْيَةِ وَتَفْجِيرُ العُقَدِ وَالحُصُونِ وَالخِتَامُ',
    short: 'أدعية تفجير العقد والختام',
    sub: 'الأدعية المنطوقة لطرد الجن العاشق وتفجير العقد والحصون والتحصين الجامع والصلاة على النبي ﷺ',
    epigraph: '«اللَّهُمَّ يَا وَاسِعَ العَطَاءِ يَا مُنْزِلَ الشِّفَاءِ»',
    image: '/art/rawdah-madinah.webp',
  },
];

export const GHAREEB_MOSULI_CHAPTERS: ChapterMeta[] = CHAPTER_DEFS.map((c, i) => ({
  number: i + 1,
  label: c.label,
  title: c.title,
  shortTitle: c.short,
  blockId: `gm_ch${i + 1}_plate`,
}));

function categoryBadge(seg: GhareebTimedSegment): string {
  const timeStr = `${formatGhareebTimestamp(seg.startSec)} – ${formatGhareebTimestamp(seg.endSec)}`;
  if (seg.category === 'quran') {
    return `قُرْآنٌ كَرِيمٌ • ${seg.quranRef?.label || ''} • ${timeStr}`;
  }
  if (seg.category === 'speech') {
    return `كَلَامٌ وَتَقْدِيمٌ • ${timeStr}`;
  }
  return `دُعَاءٌ وَاسْتِعَاذَةٌ • ${timeStr}`;
}

function categoryVariant(cat: GhareebSegmentCategory): 'emerald' | 'gold' | 'lapis' | 'crimson' {
  if (cat === 'quran') return 'emerald';
  if (cat === 'speech') return 'gold';
  return 'lapis';
}

function categoryTitle(seg: GhareebTimedSegment): string {
  if (seg.category === 'quran' && seg.quranRef) {
    return seg.quranRef.label;
  }
  if (seg.category === 'speech') {
    return 'تَقْدِيمٌ وَعُنْوَانُ الرُّقْيَةِ';
  }
  return 'دُعَاءٌ وَتَحْصِينٌ مَسْمُوعٌ';
}

function buildBlocks(): BookBlock[] {
  const blocks: BookBlock[] = [];

  CHAPTER_DEFS.forEach((c, ci) => {
    const to = ci + 1 < CHAPTER_DEFS.length ? CHAPTER_DEFS[ci + 1].from : Infinity;
    blocks.push({
      id: `gm_ch${ci + 1}_plate`,
      type: 'chapter_plate',
      chapterNumber: ci + 1,
      chapterLabel: c.label,
      title: c.title,
      subtitle: c.sub,
      epigraph: c.epigraph,
      image: c.image,
    });

    const segs = GHAREEB_SEGMENTS.filter((x) => x.startSec >= c.from && x.startSec < to);
    for (const seg of segs) {
      const id = `gm_card_${seg.id}`;
      // Only sync the spoken paragraph with the audio clip; note is separate non-recited review metadata
      GHAREEB_CLIPS[id] = [[seg.startSec, Math.max(seg.endSec, seg.startSec + 0.4)]];
      const noteText =
        seg.reviewNote && seg.quranRef
          ? `النص القرآني الموثّق: ﴿${seg.quranRef.uthmaniText}﴾ — ملاحظة المراجعة: ${seg.reviewNote}`
          : seg.reviewNote;

      blocks.push({
        id,
        type: 'dua_card',
        chapterNumber: ci + 1,
        badge: categoryBadge(seg),
        title: categoryTitle(seg),
        variant: seg.reviewNote ? 'crimson' : categoryVariant(seg.category),
        paragraphs: [seg.spokenText],
        note: noteText,
      });
    }
  });

  blocks.push({
    id: 'gm_colophon',
    type: 'colophon_seal',
    chapterNumber: CHAPTER_DEFS.length,
  });

  return blocks;
}

export const GHAREEB_MOSULI_BLOCKS: BookBlock[] = buildBlocks();
