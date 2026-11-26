import segmentsRaw from './ghareebSegments.json';
import type { BookBlock, ChapterMeta } from './bookContent';

export const GHAREEB_AUDIO_URL = '/audio/ghareeb_mosuli_full.mp3';

interface Seg {
  s: number;
  e: number;
  t: string;
}
const SEGMENTS = segmentsRaw as Seg[];

/** sourceBlockId -> ordered [startSec, endSec] per paragraph (one paragraph = one timed clip). */
export const GHAREEB_CLIPS: Record<string, [number, number][]> = {};

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[Number(d)]);
const mmss = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${ar(m)}:${ar(String(s).padStart(2, '0'))}`;
};

const CHAPTER_DEFS = [
  {
    from: 0,
    label: 'البَابُ الأَوَّلُ',
    title: 'الافتتاحُ وَالتَّحْصِينُ وَرُقْيَةُ المَسِّ العَاشِقِ',
    short: 'الافتتاح والتحصين',
    sub: 'الحمد والصلاة، ثم الرقية بالأذكار المأثورة وفاتحة الكتاب',
    epigraph: '«بِسْمِ اللَّهِ يُرْقِيكَ وَاللَّهُ يَشْفِيكَ»',
    image: '/art/quranic-light.webp',
  },
  {
    from: 142,
    label: 'البَابُ الثَّانِي',
    title: 'آيَاتُ الفَوَاحِشِ وَالمَسِّ مِنَ البَقَرَةِ إِلَى الأَنْعَامِ',
    short: 'آيات البقرة إلى الأنعام',
    sub: 'تلاوة الآيات المتعلقة بالشيطان والفاحشة مع التكرار والاستعاذة',
    epigraph: '«إِنَّمَا يَأْمُرُكُمْ بِالسُّوءِ وَالْفَحْشَاءِ»',
    image: '/art/fortress-shield.webp',
  },
  {
    from: 1210,
    label: 'البَابُ الثَّالِثُ',
    title: 'مِنَ الأَنْعَامِ إِلَى النَّاسِ — الآياتُ المُكَرَّرَةُ',
    short: 'الآيات المكررة',
    sub: 'الأعراف ويونس وهود ويوسف ومريم والنور وغيرها حتى المعوذتين',
    epigraph: '«وَإِنْ يَمْسَسْكَ اللَّهُ بِضُرٍّ فَلَا كَاشِفَ لَهُ إِلَّا هُوَ»',
    image: '/art/mihrab-dua.webp',
  },
  {
    from: 3248,
    label: 'البَابُ الرَّابِعُ',
    title: 'أَدْعِيَةُ الرُّقْيَةِ عَلَى الجِنِّ العَاشِقِ وَفَكُّ العُقَدِ',
    short: 'أدعية الرقية والختام',
    sub: 'الدعاء المنطوق بتفجير العقد والحصون والتحصين الجامع والختام',
    epigraph: '«اللَّهُمَّ فَجِّرْ عُقَدَ الجِنِّ العَاشِقِ»',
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

const VARIANTS = ['emerald', 'gold', 'lapis', 'crimson'] as const;
const PER_CARD = 5;

function build(): BookBlock[] {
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
    const segs = SEGMENTS.filter((x) => x.s >= c.from && x.s < to);
    for (let i = 0, k = 0; i < segs.length; i += PER_CARD, k++) {
      const grp = segs.slice(i, i + PER_CARD);
      const id = `gm_ch${ci + 1}_c${k}`;
      GHAREEB_CLIPS[id] = grp.map((g) => [g.s, Math.max(g.e, g.s + 0.3)] as [number, number]);
      blocks.push({
        id,
        type: 'dua_card',
        chapterNumber: ci + 1,
        badge: `بِصَوْتِ الشَّيْخِ • ${mmss(grp[0].s)} – ${mmss(grp[grp.length - 1].e)}`,
        title: 'رُقْيَةُ الغَرِيبِ المَوْصِلِيِّ',
        variant: VARIANTS[k % VARIANTS.length],
        paragraphs: grp.map((g) => g.t),
      });
    }
  });
  blocks.push({ id: 'gm_colophon', type: 'colophon_seal', chapterNumber: CHAPTER_DEFS.length });
  return blocks;
}

export const GHAREEB_MOSULI_BLOCKS: BookBlock[] = build();
